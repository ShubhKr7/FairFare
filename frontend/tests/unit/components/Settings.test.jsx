// =============================================================================
// frontend/tests/unit/components/Settings.test.jsx
// -----------------------------------------------------------------------------
// UNIT / INTEGRATION tests for frontend/src/components/Settings.jsx
// Exercises the app-lock settings section (enable/disable toggle, timeout selector).
// =============================================================================

// @vitest-environment jsdom

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import React from "react";
import { render, screen, waitFor, fireEvent, cleanup } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";

// Helper to create a mock motion component — mirrors tests/setup.js: strips
// Framer-internal props so they don't leak onto DOM elements, and forwards
// refs so source components that attach refs to motion.* elements work.
const FRAMER_PROPS = new Set([
  "initial", "animate", "transition", "exit", "variants", "variant", "custom",
  "inherit", "layout", "layoutId", "layoutRoot", "layoutScroll", "layoutAnimation",
  "onUpdate", "onAnimationStart", "onAnimationComplete", "onAnimationStop",
  "onLayout", "onLayoutStart", "onLayoutComplete",
  "drag", "dragConstraints", "dragElastic", "dragMomentum", "dragTransition",
  "dragSnapToOrigin", "dragDirectionLock", "dragEvents",
  "transformTemplate", "transformPerspective", "transformOrigin",
  "opacity", "scale", "scaleX", "scaleY", "scaleZ",
  "rotate", "rotateX", "rotateY", "rotateZ", "x", "y", "z",
]);
const isFramerProp = (key) => /^while[A-Z]/.test(key) || FRAMER_PROPS.has(key);

function createMotionComponent(tag) {
  const MotionComponent = ({ children, ...rest }, ref) => {
    const domProps = {};
    for (const [key, value] of Object.entries(rest)) {
      if (isFramerProp(key)) continue;
      domProps[key] = value;
    }
    return React.createElement(tag, { ...domProps, ref }, children);
  };
  return React.forwardRef(MotionComponent);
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
  Settings: () => React.createElement("svg", { "data-testid": "settings-icon" }),
  ArrowLeft: () => React.createElement("svg", { "data-testid": "arrow-left-icon" }),
  ShieldOff: () => React.createElement("svg", { "data-testid": "shield-icon" }),
  Fingerprint: () => React.createElement("svg", { "data-testid": "fingerprint-icon" }),
  CheckCircle2: () => React.createElement("svg", { "data-testid": "check-icon" }),
  XCircle: () => React.createElement("svg", { "data-testid": "x-icon" }),
  LogOut: () => React.createElement("svg", { "data-testid": "logout-icon" }),
  Loader2: () => React.createElement("svg", { "data-testid": "loader-icon" }),
  ChevronRight: () => React.createElement("svg", { "data-testid": "chevron-icon" }),
  User: () => React.createElement("svg", { "data-testid": "user-icon" }),
  KeyRound: () => React.createElement("svg", { "data-testid": "key-icon" }),
  Clock: () => React.createElement("svg", { "data-testid": "clock-icon" }),
  Check: () => React.createElement("svg", { "data-testid": "check-icon-plain" }),
}));

// ── Module Mocks ────────────────────────────────────────────────────────────
// vi.mock factories are hoisted above module-level declarations, so shared
// state must be created inside vi.hoisted to be visible to both the factory
// and the test bodies.

const { cookies, mockNavigate, mockAppLock, mockApi, mockToast } = vi.hoisted(() => {
  const cookies = {};
  const mockNavigate = vi.fn();
  const mockAppLock = {
    isAppLockEnabled: vi.fn(),
    isAppLockSupported: vi.fn(),
    registerAppLock: vi.fn(),
    registerPin: vi.fn(),
    disableAppLock: vi.fn(),
    getLockTimeout: vi.fn(),
    setLockTimeout: vi.fn(),
    updateLastActive: vi.fn(),
    clearAppLock: vi.fn(),
    isPinSet: vi.fn(),
    fetchAppLockState: vi.fn(),
  };
  const mockApi = {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
  };
  const mockToast = {
    success: vi.fn(),
    error: vi.fn(),
  };
  return { cookies, mockNavigate, mockAppLock, mockApi, mockToast };
});

vi.mock("js-cookie", () => ({
  default: {
    get: (key) => (key in cookies ? cookies[key] : undefined),
    set: vi.fn(),
    remove: vi.fn(),
  },
}));

vi.mock("react-router-dom", () => ({
  useNavigate: () => mockNavigate,
}));

vi.mock("../../../src/utils/appLock", () => mockAppLock);
vi.mock("../../../src/utils/api", () => ({ default: mockApi }));
vi.mock("react-hot-toast", () => ({ default: mockToast }));
vi.mock("../../../src/utils/dashboardCache", () => ({
  clearDashboardSnapshot: vi.fn(),
}));

import Settings from "../../../src/components/Settings";

function setCookies(obj) {
  for (const k of Object.keys(cookies)) delete cookies[k];
  Object.assign(cookies, obj);
}

describe("Settings component — App Lock", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    setCookies({ id: "user_123", authToken: "jwt_123" });
    localStorage.clear();
    localStorage.setItem(
      "user",
      JSON.stringify({ username: "alice", email: "alice@example.com" })
    );
    // Suppress JSDOM not implemented window.scrollTo
    window.scrollTo = vi.fn();
  });

  afterEach(() => {
    cleanup();
  });

  it("renders app lock section with current status (disabled by default)", async () => {
    mockAppLock.isAppLockEnabled.mockResolvedValue(false);
    mockAppLock.getLockTimeout.mockResolvedValue(60);
    mockAppLock.isAppLockSupported.mockResolvedValue(true);

    render(<Settings />);

    await waitFor(() => {
      expect(screen.getByText("App Lock (Fingerprint/PIN)")).toBeInTheDocument();
    });

    const toggleBtn = screen.getByRole("button", { name: /Enable app lock/i });
    expect(toggleBtn).toBeInTheDocument();
    // Timeout options live behind the "Lock after" row and only render when
    // the lock is enabled, so they must not be visible when it is disabled.
    expect(screen.queryByText("Lock after")).not.toBeInTheDocument();
  });

  it("renders app lock section as enabled and shows timeout buttons", async () => {
    mockAppLock.isAppLockEnabled.mockResolvedValue(true);
    mockAppLock.getLockTimeout.mockResolvedValue(60);
    mockAppLock.isAppLockSupported.mockResolvedValue(true);

    render(<Settings />);

    await waitFor(() => {
      expect(
        screen.getByText((content, element) => content.includes("Enabled — FairFare locks after"))
      ).toBeInTheDocument();
    });

    // The "Lock after" row is visible when enabled; open the modal to reveal options
    fireEvent.click(screen.getByText("Lock after"));

    // Use an anchored alternation so only the 6 option buttons match (the
    // broad /sec|min$/i would also match the "Lock after" row badge).
    const timeoutBtns = screen.getAllByRole("button", {
      name: /^(10 sec|30 sec|1 min|5 min|15 min|30 min)$/i,
    });
    expect(timeoutBtns).toHaveLength(6);
  });

  it("registers app lock when user clicks enable toggle", async () => {
    mockAppLock.isAppLockEnabled.mockResolvedValue(false);
    mockAppLock.getLockTimeout.mockResolvedValue(60);
    mockAppLock.isAppLockSupported.mockResolvedValue(true);
    mockAppLock.registerPin.mockResolvedValue(true);
    mockAppLock.registerAppLock.mockResolvedValue(true);
    mockAppLock.fetchAppLockState.mockResolvedValue({});

    render(<Settings />);

    await waitFor(() => {
      expect(screen.getByText("App Lock (Fingerprint/PIN)")).toBeInTheDocument();
    });

    // The enable path asks for a mandatory PIN via window.prompt before
    // registering anything; jsdom's prompt returns null by default, which
    // would bail out before registerAppLock is called.
    window.prompt = vi.fn().mockReturnValue("1234");

    const toggleBtn = screen.getByRole("button", { name: /Enable app lock/i });
    fireEvent.click(toggleBtn);

    await waitFor(() => {
      expect(mockAppLock.registerPin).toHaveBeenCalledWith("1234");
      expect(mockAppLock.registerAppLock).toHaveBeenCalled();
    });
  });

  it("disables app lock when user clicks disable toggle while enabled", async () => {
    mockAppLock.isAppLockEnabled.mockResolvedValue(true);
    mockAppLock.getLockTimeout.mockResolvedValue(60);
    mockAppLock.isAppLockSupported.mockResolvedValue(true);
    mockAppLock.disableAppLock.mockResolvedValue(true);
    mockAppLock.fetchAppLockState.mockResolvedValue({});

    render(<Settings />);

    await waitFor(() => {
      expect(screen.getByText("App Lock (Fingerprint/PIN)")).toBeInTheDocument();
    });

    const toggleBtn = screen.getByRole("button", { name: /Disable app lock/i });
    fireEvent.click(toggleBtn);

    await waitFor(() => {
      expect(mockAppLock.disableAppLock).toHaveBeenCalled();
    });
  });

  it("updates timeout when user clicks a timeout option", async () => {
    mockAppLock.isAppLockEnabled.mockResolvedValue(true);
    mockAppLock.getLockTimeout.mockResolvedValue(60);
    mockAppLock.isAppLockSupported.mockResolvedValue(true);
    mockAppLock.setLockTimeout.mockResolvedValue(true);
    mockAppLock.fetchAppLockState.mockResolvedValue({});

    render(<Settings />);

    await waitFor(() => {
      expect(screen.getByText("App Lock (Fingerprint/PIN)")).toBeInTheDocument();
    });

    // Open the timeout modal, then pick an option by its exact label
    fireEvent.click(screen.getByText("Lock after"));
    const timeoutBtns = screen.getAllByRole("button", { name: /^(30 sec)$/i });
    fireEvent.click(timeoutBtns[0]);

    await waitFor(() => {
      expect(mockAppLock.setLockTimeout).toHaveBeenCalledWith(30);
    });
  });
});