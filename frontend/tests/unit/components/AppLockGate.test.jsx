// =============================================================================
// frontend/tests/unit/components/AppLockGate.test.jsx
// -----------------------------------------------------------------------------
// UNIT / INTEGRATION tests for frontend/src/components/AppLockGate.jsx
// Uses jsdom environment for React component mounting and DOM events.
// =============================================================================

// @vitest-environment jsdom

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import React from "react";
import { render, screen, waitFor, fireEvent, cleanup } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";

// Helper to create a mock motion component
function createMotionComponent(tag) {
  return ({ children, ...rest }) => {
    return React.createElement(tag, rest, children);
  };
}

// Stub framer-motion components for tests
// motion.button, motion.div, motion.span, motion.p, etc. are used as tag factories
vi.mock("framer-motion", () => ({
  motion: new Proxy(
    {},
    {
      get: (_, tag) => createMotionComponent(tag),
    }
  ),
  AnimatePresence: ({ children }) => children,
}));

// Stub lucide-react icons
vi.mock("lucide-react", () => ({
  Fingerprint: () => React.createElement("svg", { "data-testid": "fingerprint-icon" }),
  AlertCircle: () => React.createElement("svg", { "data-testid": "alert-icon" }),
}));

// ── Module Mocks ────────────────────────────────────────────────────────────
// vi.mock factories are hoisted above module-level declarations, so shared
// state (the cookie jar, the appLock mock object) must be created inside
// vi.hoisted to be visible to both the factory and the test bodies.

const { cookies, mockAppLock } = vi.hoisted(() => {
  const cookies = {};
  const mockAppLock = {
    fetchAppLockState: vi.fn(),
    isAppLockEnabledSync: vi.fn(),
    shouldLockNowSync: vi.fn(),
    updateLastActive: vi.fn(),
    verifyAppLock: vi.fn(),
    disableAppLock: vi.fn(),
    clearAppLock: vi.fn(),
    LAST_ACTIVE_KEY: "fairfare-applock-last-active",
  };
  return { cookies, mockAppLock };
});

vi.mock("js-cookie", () => ({
  default: {
    get: (key) => (key in cookies ? cookies[key] : undefined),
    set: vi.fn(),
    remove: vi.fn(),
  },
}));

vi.mock("../../../src/utils/appLock", () => mockAppLock);

import AppLockGate from "../../../src/components/AppLockGate";

function setCookies(obj) {
  for (const k of Object.keys(cookies)) delete cookies[k];
  Object.assign(cookies, obj);
}

describe("AppLockGate component", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    setCookies({});
    localStorage.clear();
  });

  afterEach(() => {
    cleanup();
  });

  it("renders children immediately if user is not authenticated (no cookies)", async () => {
    setCookies({});
    mockAppLock.fetchAppLockState.mockResolvedValue({ appLockEnabled: false });

    render(
      <AppLockGate>
        <div data-testid="protected-content">Dashboard Content</div>
      </AppLockGate>
    );

    await waitFor(() => {
      expect(screen.getByTestId("protected-content")).toBeInTheDocument();
    });
    expect(mockAppLock.fetchAppLockState).not.toHaveBeenCalled();
  });

  it("renders children if app lock is disabled", async () => {
    setCookies({ id: "user_123", authToken: "jwt_token_abc" });
    mockAppLock.fetchAppLockState.mockResolvedValue({ appLockEnabled: false });
    mockAppLock.isAppLockEnabledSync.mockReturnValue(false);

    render(
      <AppLockGate>
        <div data-testid="protected-content">Dashboard Content</div>
      </AppLockGate>
    );

    await waitFor(() => {
      expect(screen.getByTestId("protected-content")).toBeInTheDocument();
    });
  });

  it("shows the lock screen when app lock is enabled and shouldLockNowSync is true", async () => {
    setCookies({ id: "user_123", authToken: "jwt_token_abc" });
    mockAppLock.fetchAppLockState.mockResolvedValue({ appLockEnabled: true });
    mockAppLock.isAppLockEnabledSync.mockReturnValue(true);
    mockAppLock.shouldLockNowSync.mockReturnValue(true);

    render(
      <AppLockGate>
        <div data-testid="protected-content">Dashboard Content</div>
      </AppLockGate>
    );

    await waitFor(() => {
      expect(screen.getByText("FairFare is Locked")).toBeInTheDocument();
    });
    expect(screen.queryByTestId("protected-content")).not.toBeInTheDocument();
  });

  it("unlocks successfully when biometric verification passes", async () => {
    setCookies({ id: "user_123", authToken: "jwt_token_abc" });
    mockAppLock.fetchAppLockState.mockResolvedValue({ appLockEnabled: true });
    mockAppLock.isAppLockEnabledSync.mockReturnValue(true);
    mockAppLock.shouldLockNowSync.mockReturnValue(true);
    mockAppLock.verifyAppLock.mockResolvedValue(true);

    render(
      <AppLockGate>
        <div data-testid="protected-content">Dashboard Content</div>
      </AppLockGate>
    );

    await waitFor(() => {
      expect(screen.getByText("FairFare is Locked")).toBeInTheDocument();
    });

    const unlockButton = screen.getByRole("button", { name: /Unlock with Fingerprint/i });
    fireEvent.click(unlockButton);

    await waitFor(() => {
      expect(screen.getByTestId("protected-content")).toBeInTheDocument();
    });
    expect(mockAppLock.updateLastActive).toHaveBeenCalled();
  });

  it("displays an error message when biometric verification fails", async () => {
    setCookies({ id: "user_123", authToken: "jwt_token_abc" });
    mockAppLock.fetchAppLockState.mockResolvedValue({ appLockEnabled: true });
    mockAppLock.isAppLockEnabledSync.mockReturnValue(true);
    mockAppLock.shouldLockNowSync.mockReturnValue(true);
    mockAppLock.verifyAppLock.mockResolvedValue(false);

    // Spy console.error to silence expected error logging in test output
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});

    render(
      <AppLockGate>
        <div data-testid="protected-content">Dashboard Content</div>
      </AppLockGate>
    );

    await waitFor(() => {
      expect(screen.getByText("FairFare is Locked")).toBeInTheDocument();
    });

    const unlockButton = screen.getByRole("button", { name: /Unlock with Fingerprint/i });
    fireEvent.click(unlockButton);

    await waitFor(() => {
      expect(
        screen.getByText("Fingerprint verification failed. Please try again.")
      ).toBeInTheDocument();
    });

    spy.mockRestore();
  });

  it("supports emergency exit which disables app lock and dismisses gate", async () => {
    setCookies({ id: "user_123", authToken: "jwt_token_abc" });
    mockAppLock.fetchAppLockState.mockResolvedValue({ appLockEnabled: true });
    mockAppLock.isAppLockEnabledSync.mockReturnValue(true);
    mockAppLock.shouldLockNowSync.mockReturnValue(true);

    render(
      <AppLockGate>
        <div data-testid="protected-content">Dashboard Content</div>
      </AppLockGate>
    );

    await waitFor(() => {
      expect(screen.getByText("FairFare is Locked")).toBeInTheDocument();
    });

    const emergencyButton = screen.getByText(/Emergency: turn off app lock/i);
    fireEvent.click(emergencyButton);

    expect(mockAppLock.disableAppLock).toHaveBeenCalled();
  });
});