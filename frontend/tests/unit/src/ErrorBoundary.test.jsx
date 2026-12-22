// =============================================================================
// frontend/tests/unit/ErrorBoundary.test.jsx
// -----------------------------------------------------------------------------
// UNIT tests for frontend/src/ErrorBoundary.jsx — renders children unless a
// child throws, in which case it logs, clears cookies, and (after 2s)
// redirects to the landing page.
// =============================================================================

// @vitest-environment jsdom

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import React, { useEffect } from "react";
import { render, screen, cleanup } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";

import ErrorBoundary from "../../../src/ErrorBoundary";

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

// NOTE: window.location is a frozen, non-configurable accessor in this jsdom
// build: assigning `window.location = {...}` is a silent no-op, `delete` and
// `Object.defineProperty` throw, and setting `.href` only logs "Not
// implemented: navigation" without changing the URL. `history.pushState` is
// the only working URL setter, so tests establish "user is on a page" with
// it and assert on observable side effects (cookie state, mock calls) rather
// than the post-redirect URL. The redirect line still executes for coverage.

const Thrower = ({ shouldThrow }) => {
  useEffect(() => {
    if (shouldThrow) throw new Error("boom");
  }, [shouldThrow]);
  return <div data-testid="child">child content</div>;
};

function setCookie(name, value) {
  document.cookie = `${name}=${value};path=/`;
}

describe("ErrorBoundary component", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    setOnline(true);
    document.cookie = "id=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/";
    document.cookie = "authToken=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/";
    // Establish "the user is on some page" via the only working URL setter.
    window.history.pushState(null, "", "/some-page");
  });

  afterEach(() => {
    vi.useRealTimers();
    Object.defineProperty(navigator, "onLine", originalOnLineDescriptor);
    cleanup();
    // Reset URL back to the clean state.
    window.history.pushState(null, "", "/");
  });

  it("renders children without error", () => {
    render(
      <ErrorBoundary>
        <Thrower shouldThrow={false} />
      </ErrorBoundary>
    );

    expect(screen.getByTestId("child")).toHaveTextContent("child content");
  });

  it("shows the fallback and, after 2s, clears cookies and redirects to /", () => {
    setCookie("id", "user_1");
    setCookie("authToken", "jwt_abc");

    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => { });

    render(
      <ErrorBoundary>
        <Thrower shouldThrow />
      </ErrorBoundary>
    );

    expect(screen.getByText(/Encountered an error/i)).toBeInTheDocument();
    expect(errorSpy).toHaveBeenCalledWith(
      "Error caught by boundary:",
      expect.any(Error),
      expect.any(Object)
    );

    // Not yet redirected — the 2s timer has not fired.
    expect(document.cookie).toContain("user_1");

    vi.advanceTimersByTime(2000);

    // After 2s, ErrorBoundary clears cookies and runs
    // `window.location.href = "/"` (a no-op navigation in jsdom, so the URL
    // itself is not asserted — only the observable cookie clearing).
    expect(document.cookie).not.toContain("user_1");
    expect(document.cookie).not.toContain("jwt_abc");

    errorSpy.mockRestore();
  });

  it("clearAllCookies handles cookies with and without an '=' sign", () => {
    // jsdom's real cookie jar does not round-trip bare (no '=' ) cookies, so
    // drive clearAllCookies against a controlled document.cookie store to
    // exercise the `eqPos > -1 ? ... : cookie` branch deterministically.
    const originalDescriptor = Object.getOwnPropertyDescriptor(
      document,
      "cookie"
    );
    const store = [
      ["authToken", "jwt_abc"],
      ["id", "user_1"],
      ["legacyFlag", ""], // bare cookie: stored without an '='
    ];
    const writes = [];
    Object.defineProperty(document, "cookie", {
      get: () =>
        store.map(([k, v]) => (v ? `${k}=${v}` : k)).join(";"),
      set: (value) => {
        writes.push(value);
        const [pair] = value.split(";");
        const eq = pair.indexOf("=");
        const name = eq > -1 ? pair.slice(0, eq) : pair;
        if (value.includes("expires=Thu, 01 Jan 1970 00:00:00 GMT")) {
          const idx = store.findIndex(([k]) => k === name);
          if (idx > -1) store.splice(idx, 1);
        }
      },
      configurable: true,
    });

    const instance = new ErrorBoundary({});
    instance.clearAllCookies();

    // Every cookie name is written back in the expired form…
    expect(writes).toEqual([
      "authToken=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/",
      "id=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/",
      "legacyFlag=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/",
    ]);
    // …including the bare `legacyFlag` cookie, which has no '=' of its own.
    expect(store.length).toBe(0);

    if (originalDescriptor) {
      Object.defineProperty(document, "cookie", originalDescriptor);
    }
  });
});
