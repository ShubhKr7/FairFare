// =============================================================================
// frontend/tests/setup.js
// -----------------------------------------------------------------------------
// Global test setup and mocks for Vitest
// =============================================================================

import { vi } from "vitest";
import React from "react";
import "@testing-library/jest-dom";

// Framer-motion props that must NOT be forwarded to a real DOM element,
// otherwise React warns "does not recognize the `X` prop". `whileX` are
// matched by the regex; the rest are enumerated animation/layout/geometry values.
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

// Helper to create a mock motion component. Wraps in forwardRef because source
// components attach DOM refs (e.g. filter dialogs) to motion.* elements, and
// strips Framer-internal animation props that would leak onto the DOM element.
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

// Stub framer-motion components globally
vi.mock("framer-motion", () => ({
  motion: new Proxy(
    {},
    {
      get: (_, tag) => createMotionComponent(tag),
    }
  ),
  AnimatePresence: ({ children }) => children,
}));

// Stub lucide-react icons globally
vi.mock("lucide-react", async () => {
  const actual = await vi.importActual("lucide-react");
  return {
    ...actual,
    Search: () => React.createElement("svg", { "data-testid": "search-icon" }),
    X: () => React.createElement("svg", { "data-testid": "x-icon" }),
    MoreVertical: () => React.createElement("svg", { "data-testid": "more-vertical-icon" }),
    Filter: () => React.createElement("svg", { "data-testid": "filter-icon" }),
    Bell: () => React.createElement("svg", { "data-testid": "bell-icon" }),
    CheckCircle: () => React.createElement("svg", { "data-testid": "check-circle-icon" }),
    Pencil: () => React.createElement("svg", { "data-testid": "pencil-icon" }),
    Image: () => React.createElement("svg", { "data-testid": "image-icon" }),
    Trash2: () => React.createElement("svg", { "data-testid": "trash-icon" }),
    Forward: () => React.createElement("svg", { "data-testid": "forward-icon" }),
    Home: () => React.createElement("svg", { "data-testid": "home-icon" }),
    Users: () => React.createElement("svg", { "data-testid": "users-icon" }),
    Compass: () => React.createElement("svg", { "data-testid": "compass-icon" }),
    BarChart2: () => React.createElement("svg", { "data-testid": "barchart2-icon" }),
    Plus: () => React.createElement("svg", { "data-testid": "plus-icon" }),
    Receipt: () => React.createElement("svg", { "data-testid": "receipt-icon" }),
    Wallet: () => React.createElement("svg", { "data-testid": "wallet-icon" }),
    Sparkles: () => React.createElement("svg", { "data-testid": "sparkles-icon" }),
    ArrowLeft: () => React.createElement("svg", { "data-testid": "arrow-left-icon" }),
    Loader2: () => React.createElement("svg", { "data-testid": "loader2-icon", role: "status" }),
    ChevronRight: () => React.createElement("svg", { "data-testid": "chevron-right-icon" }),
  };
});

// Stub react-icons/fa globally
vi.mock("react-icons/fa", () => ({
  FaBell: () => React.createElement("svg", { "data-testid": "fa-bell-icon" }),
  FaShareAlt: () => React.createElement("svg", { "data-testid": "fa-share-icon" }),
  FaMagic: () => React.createElement("svg", { "data-testid": "fa-magic-icon" }),
  FaRobot: () => React.createElement("svg", { "data-testid": "fa-robot-icon" }),
}));

// Suppress JSDOM not implemented window.scrollTo
if (typeof window !== "undefined") {
  window.scrollTo = vi.fn();
}

// Signatures of log lines emitted by source code in its normal (test-triggered)
// flows. Tests assert on state/effects, not on these, so we keep the output clean
// while still surfacing any *unexpected* console error/log.
const SUPPRESSED_LOG_SIGNATURES = [
  "not implemented",
  "scrollTo",
  "Sign out",
  "Failed to sync user data",
  "Error logging in",
  "Google Auth Error",
];

const isSuppressed = (msg) =>
  SUPPRESSED_LOG_SIGNATURES.some((s) => String(msg).includes(s));

// Suppress console.error for known JSDOM / source-flow warnings
const originalError = console.error;
console.error = (...args) => {
  if (args[0] != null && isSuppressed(args[0])) return;
  originalError(...args);
};

// Suppress known source code log lines (e.g. the "Sign out" log in signOut.js)
const originalLog = console.log;
console.log = (...args) => {
  if (args[0] != null && isSuppressed(args[0])) return;
  originalLog(...args);
};