// =============================================================================
// frontend/tests/unit/NotFound.test.jsx
// -----------------------------------------------------------------------------
// UNIT tests for frontend/src/NotFound.jsx
// =============================================================================

// @vitest-environment jsdom

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { MemoryRouter, Routes, Route } from "react-router-dom";

import NotFound from "../../../src/NotFound";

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

describe("NotFound page", () => {
  beforeEach(() => {
    vi.mocked(window.scrollTo).mockClear();
    setOnline(true);
  });

  afterEach(() => {
    Object.defineProperty(navigator, "onLine", originalOnLineDescriptor);
  });

  it("renders the 404 message and home link", () => {
    render(
      <MemoryRouter initialEntries={["/does-not-exist"]}>
        <Routes>
          <Route path="/" element={<div data-testid="home">Home</div>} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText("404 - Page Not Found")).toBeInTheDocument();
    expect(
      screen.getByText("The page you're looking for doesn't exist.")
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Go Back Home/i })).toBeInTheDocument();
  });

  it("scrolls to the top on mount", () => {
    render(
      <MemoryRouter initialEntries={["/does-not-exist"]}>
        <Routes>
          <Route path="*" element={<NotFound />} />
        </Routes>
      </MemoryRouter>
    );

    expect(window.scrollTo).toHaveBeenCalledWith({
      top: 0,
      left: 0,
      behavior: "smooth",
    });
  });

  it("navigates home when the Go Back Home link is clicked", () => {
    render(
      <MemoryRouter initialEntries={["/does-not-exist"]}>
        <Routes>
          <Route path="/" element={<div data-testid="home">Home</div>} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole("link", { name: /Go Back Home/i }));

    expect(screen.getByTestId("home")).toBeInTheDocument();
  });
});
