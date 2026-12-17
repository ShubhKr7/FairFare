// =============================================================================
// frontend/tests/setup.js
// -----------------------------------------------------------------------------
// Global test setup and mocks for Vitest
// =============================================================================

import { vi } from "vitest";
import React from "react";

// Helper to create a mock motion component
function createMotionComponent(tag) {
  return ({ children, ...rest }) => {
    return React.createElement(tag, rest, children);
  };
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
vi.mock("lucide-react", () => ({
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
}));

// Stub react-icons/fa globally
vi.mock("react-icons/fa", () => ({
  FaBell: () => React.createElement("svg", { "data-testid": "fa-bell-icon" }),
  FaShareAlt: () => React.createElement("svg", { "data-testid": "fa-share-icon" }),
}));

// Suppress JSDOM not implemented window.scrollTo
if (typeof window !== "undefined") {
  window.scrollTo = vi.fn();
}

// Suppress console.error for known JSDOM warnings
const originalError = console.error;
console.error = (...args) => {
  if (args[0]?.includes?.("not implemented") || args[0]?.includes?.("scrollTo")) {
    return;
  }
  originalError(...args);
};