// =============================================================================
// frontend/tests/unit/ComingSoon.test.jsx
// -----------------------------------------------------------------------------
// UNIT tests for frontend/src/ComingSoon.jsx
// =============================================================================

// @vitest-environment jsdom

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { MemoryRouter, Routes, Route } from "react-router-dom";

// ── Restore navigator.onLine after each test (jsdom re-init) ───────────────
const originalOnLineDescriptor = Object.getOwnPropertyDescriptor(
  Object.getPrototypeOf(navigator),
  "onLine"
);

function setOnline(online) {
  Object.defineProperty(navigator, "onLine", {
    value: online,
    configurable: true,
    writable: true,
  });
}

// The global react-icons/fa stub (tests/setup.js) only defines FaBell and
// FaShareAlt; ComingSoon uses FaHourglassHalf, so stub it locally here.
vi.mock("react-icons/fa", () => ({
  FaHourglassHalf: () =>
    React.createElement("svg", { "data-testid": "hourglass-icon" }),
}));

import ComingSoon from "../../../src/ComingSoon";

function renderComingSoon() {
  return render(
    <MemoryRouter initialEntries={["/some-feature"]}>
      <Routes>
        <Route path="/dashboard" element={<div data-testid="dash">Dashboard</div>} />
        <Route path="*" element={<ComingSoon />} />
      </Routes>
    </MemoryRouter>
  );
}

describe("ComingSoon page", () => {
  beforeEach(() => {
    setOnline(true);
  });

  afterEach(() => {
    Object.defineProperty(navigator, "onLine", originalOnLineDescriptor);
  });

  it("renders the heading, copy, and hourglass icon", () => {
    renderComingSoon();

    expect(screen.getByText(/FairFare/)).toBeInTheDocument();
    expect(screen.getByText(/Coming Soon/i)).toBeInTheDocument();
    expect(screen.getByTestId("hourglass-icon")).toBeInTheDocument();
  });

  it("navigates to /dashboard when the back-to-dashboard button is clicked", () => {
    renderComingSoon();

    fireEvent.click(screen.getByRole("button", { name: /Take me back to dashboard/i }));

    expect(screen.getByTestId("dash")).toBeInTheDocument();
  });
});