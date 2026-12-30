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
  LogOut: () => React.createElement("svg", { "data-testid": "logout-icon" }),
}));

// ── Module Mocks ────────────────────────────────────────────────────────────
// vi.mock factories are hoisted above module-level declarations, so shared
// state (the cookie jar, the appLock mock object) must be created inside
// vi.hoisted to be visible to both the factory and the test bodies.

const { cookies, mockAppLock, mockCookiesRemove } = vi.hoisted(() => {
  const cookies = {};
  const mockAppLock = {
    fetchAppLockState: vi.fn(),
    isAppLockEnabledSync: vi.fn(),
    isAppLockExpired: vi.fn(),
    shouldLockNowSync: vi.fn(),
    updateLastActive: vi.fn(),
    verifyAppLock: vi.fn(),
    verifyPin: vi.fn(),
    disableAppLock: vi.fn(),
    clearAppLock: vi.fn(),
    clearCredential: vi.fn(),
    hasPinSet: vi.fn(),
    hasCredential: vi.fn(),
    registerPin: vi.fn(),
    LAST_ACTIVE_KEY: "fairfare-applock-last-active",
  };
  const mockCookiesRemove = vi.fn();
  return { cookies, mockAppLock, mockCookiesRemove };
});

vi.mock("js-cookie", () => ({
  default: {
    get: (key) => (key in cookies ? cookies[key] : undefined),
    set: vi.fn(),
    remove: mockCookiesRemove,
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

  it("shows the lock screen when app lock is enabled and the lock has expired", async () => {
    setCookies({ id: "user_123", authToken: "jwt_token_abc" });
    mockAppLock.fetchAppLockState.mockResolvedValue({ appLockEnabled: true });
    mockAppLock.isAppLockEnabledSync.mockReturnValue(true);
    mockAppLock.isAppLockExpired.mockReturnValue(true);
    mockAppLock.hasPinSet.mockReturnValue(true);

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
    mockAppLock.isAppLockExpired.mockReturnValue(true);
    mockAppLock.hasPinSet.mockReturnValue(true);
    mockAppLock.hasCredential.mockReturnValue(true);
    mockAppLock.verifyAppLock.mockResolvedValue(true);

    render(
      <AppLockGate>
        <div data-testid="protected-content">Dashboard Content</div>
      </AppLockGate>
    );

    await waitFor(() => {
      expect(screen.getByText("FairFare is Locked")).toBeInTheDocument();
    });

    const unlockButton = screen.getByRole("button", { name: /Use Fingerprint/i });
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
    mockAppLock.isAppLockExpired.mockReturnValue(true);
    mockAppLock.hasPinSet.mockReturnValue(true);
    mockAppLock.hasCredential.mockReturnValue(true);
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

    const unlockButton = screen.getByRole("button", { name: /Use Fingerprint/i });
    fireEvent.click(unlockButton);

    await waitFor(() => {
      expect(
        screen.getByText("Authentication failed. Please try again.")
      ).toBeInTheDocument();
    });

    spy.mockRestore();
  });

  it("Sign out button opens the sign-out confirmation modal", async () => {
    setCookies({ id: "user_123", authToken: "jwt_token_abc" });
    mockAppLock.fetchAppLockState.mockResolvedValue({ appLockEnabled: true });
    mockAppLock.isAppLockEnabledSync.mockReturnValue(true);
    mockAppLock.isAppLockExpired.mockReturnValue(true);
    mockAppLock.hasPinSet.mockReturnValue(true);

    render(
      <AppLockGate>
        <div data-testid="protected-content">Dashboard Content</div>
      </AppLockGate>
    );

    await waitFor(() => {
      expect(screen.getByText("FairFare is Locked")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: /^Sign out$/ }));

    await waitFor(() => {
      expect(screen.getByText("Confirm Sign Out")).toBeInTheDocument();
    });
  });

  it("KEEPS gate locked when fetchAppLockState fails (returns null) but localStorage says lock is enabled", async () => {
    setCookies({ id: "user_123", authToken: "jwt_token_abc" });
    // Simulate backend fetch failure (e.g., 401, network error)
    mockAppLock.fetchAppLockState.mockResolvedValue(null);
    // But localStorage says app lock IS enabled
    mockAppLock.isAppLockEnabledSync.mockReturnValue(true);
    // Hard refresh fails closed: lock shows whenever the last activity has
    // expired (or is unknown), and a PIN is set so the main lock screen
    // (not the mandatory PIN-setup screen) is what renders.
    mockAppLock.isAppLockExpired.mockReturnValue(true);
    mockAppLock.hasPinSet.mockReturnValue(true);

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

  it("allows access when fetchAppLockState fails (returns null) and localStorage says lock is DISABLED", async () => {
    setCookies({ id: "user_123", authToken: "jwt_token_abc" });
    // Simulate backend fetch failure
    mockAppLock.fetchAppLockState.mockResolvedValue(null);
    // But localStorage says app lock is NOT enabled
    mockAppLock.isAppLockEnabledSync.mockReturnValue(false);

    render(
      <AppLockGate>
        <div data-testid="protected-content">Dashboard Content</div>
      </AppLockGate>
    );

    await waitFor(() => {
      expect(screen.getByTestId("protected-content")).toBeInTheDocument();
    });
    expect(screen.queryByText("FairFare is Locked")).not.toBeInTheDocument();
  });

  it("allows access when backend explicitly returns appLockEnabled: false", async () => {
    setCookies({ id: "user_123", authToken: "jwt_token_abc" });
    // Backend explicitly says lock is disabled
    mockAppLock.fetchAppLockState.mockResolvedValue({ appLockEnabled: false });
    // localStorage might still have old state, but backend should win
    mockAppLock.isAppLockEnabledSync.mockReturnValue(true);

    render(
      <AppLockGate>
        <div data-testid="protected-content">Dashboard Content</div>
      </AppLockGate>
    );

    await waitFor(() => {
      expect(screen.getByTestId("protected-content")).toBeInTheDocument();
    });
    expect(screen.queryByText("FairFare is Locked")).not.toBeInTheDocument();
  });

  it("KEEPS gate locked when fetchAppLockState throws an unexpected rejection and lock is enabled locally", async () => {
    setCookies({ id: "user_123", authToken: "jwt_token_abc" });
    mockAppLock.fetchAppLockState.mockRejectedValue(new Error("Network connection lost"));
    mockAppLock.isAppLockEnabledSync.mockReturnValue(true);
    mockAppLock.isAppLockExpired.mockReturnValue(true);
    mockAppLock.hasPinSet.mockReturnValue(true);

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

  it("signs out via the confirm modal: disables lock, clears state, removes cookies", async () => {
    setCookies({ id: "user_123", authToken: "jwt_token_abc" });
    mockAppLock.fetchAppLockState.mockResolvedValue({ appLockEnabled: true });
    mockAppLock.isAppLockEnabledSync.mockReturnValue(true);
    mockAppLock.isAppLockExpired.mockReturnValue(true);
    mockAppLock.hasPinSet.mockReturnValue(true);
    mockAppLock.disableAppLock.mockResolvedValue(true);

    // NOTE: window.location cannot be assigned/deleted/redefined in jsdom
    // (frozen, non-configurable accessor), and setting .href only logs a
    // "navigation not implemented" warning — the URL never actually changes.
    // So we trigger the code path and assert on its observable side effects
    // (mock calls, cookie removal) instead of the post-redirect URL.
    const cookiesRemoveBefore = mockCookiesRemove.mock.calls.length;

    render(
      <AppLockGate>
        <div data-testid="protected-content">Dashboard Content</div>
      </AppLockGate>
    );

    await waitFor(() => {
      expect(screen.getByText("FairFare is Locked")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: /^Sign out$/ }));
    await waitFor(() => {
      expect(screen.getByText("Confirm Sign Out")).toBeInTheDocument();
    });

    // Confirm modal's "Sign Out" button (distinct from the "Sign out" trigger)
    fireEvent.click(screen.getByRole("button", { name: /^Sign Out$/ }));

    await waitFor(() => {
      expect(mockAppLock.disableAppLock).toHaveBeenCalled();
      expect(mockAppLock.clearAppLock).toHaveBeenCalled();
      // Observable side effects of handleSignOut: cookie removal
      // (the `window.location.href = "/log-in"` line still executes for
      // coverage, but the URL itself is not observable in jsdom).
      expect(mockCookiesRemove.mock.calls.length).toBeGreaterThan(cookiesRemoveBefore);
      expect(mockCookiesRemove).toHaveBeenCalledWith("id");
      expect(mockCookiesRemove).toHaveBeenCalledWith("authToken");
    });
  });

  it("does not show PIN Setup Required when user has not opted in to fingerprint lock or PIN", async () => {
    setCookies({ id: "user_123", authToken: "jwt_token_abc" });
    mockAppLock.fetchAppLockState.mockResolvedValue({
      appLockEnabled: true,
      appLockCredentialId: null,
      appLockPinEnc: null,
    });
    mockAppLock.isAppLockEnabledSync.mockReturnValue(true);
    mockAppLock.isAppLockExpired.mockReturnValue(true);
    mockAppLock.hasCredential.mockReturnValue(false);
    mockAppLock.hasPinSet.mockReturnValue(false);

    render(
      <AppLockGate>
        <div data-testid="protected-content">Dashboard Content</div>
      </AppLockGate>
    );

    await waitFor(() => {
      expect(mockAppLock.fetchAppLockState).toHaveBeenCalled();
      expect(screen.getByTestId("protected-content")).toBeInTheDocument();
    });
    expect(screen.queryByText("PIN Setup Required")).not.toBeInTheDocument();
  });

  it("shows PIN Setup Required when fingerprint credential is enrolled without a PIN", async () => {
    setCookies({ id: "user_123", authToken: "jwt_token_abc" });
    mockAppLock.fetchAppLockState.mockResolvedValue({
      appLockEnabled: true,
      appLockCredentialId: "cred_123",
      appLockPinEnc: null,
    });
    mockAppLock.isAppLockEnabledSync.mockReturnValue(true);
    mockAppLock.isAppLockExpired.mockReturnValue(true);
    mockAppLock.hasCredential.mockReturnValue(true);
    mockAppLock.hasPinSet.mockReturnValue(false);

    render(
      <AppLockGate>
        <div data-testid="protected-content">Dashboard Content</div>
      </AppLockGate>
    );

    await waitFor(() => {
      expect(screen.getByText("PIN Setup Required")).toBeInTheDocument();
    });
    expect(screen.queryByTestId("protected-content")).not.toBeInTheDocument();
  });
});