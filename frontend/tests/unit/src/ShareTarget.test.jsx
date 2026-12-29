// =============================================================================
// frontend/tests/unit/ShareTarget.test.jsx
// -----------------------------------------------------------------------------
// UNIT tests for frontend/src/ShareTarget.jsx — the Web Share Target landing
// route that immediately redirects to /dashboard (replace).
// =============================================================================

// @vitest-environment jsdom

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import React from "react";
import { render, screen } from "@testing-library/react";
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

import ShareTarget from "../../../src/ShareTarget";

describe("ShareTarget component", () => {
  beforeEach(() => {
    setOnline(true);
  });

  afterEach(() => {
    Object.defineProperty(navigator, "onLine", originalOnLineDescriptor);
  });

  it("redirects to /dashboard", () => {
    render(
      <MemoryRouter initialEntries={["/share-target"]}>
        <Routes>
          <Route path="/dashboard" element={<div data-testid="dash">Dashboard</div>} />
          <Route path="/share-target" element={<ShareTarget />} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByTestId("dash")).toBeInTheDocument();
  });

  it("renders nothing itself", () => {
    const { container } = render(
      <MemoryRouter initialEntries={["/share-target"]}>
        <Routes>
          <Route path="/dashboard" element={<div data-testid="dash">Dashboard</div>} />
          <Route path="/share-target" element={<ShareTarget />} />
        </Routes>
      </MemoryRouter>
    );

    // ShareTarget's own route element is replaced (navigate replace), so the
    // share-target route contributes no DOM of its own.
    expect(container.querySelector("[data-testid='share-target']")).toBeNull();
  });
});
