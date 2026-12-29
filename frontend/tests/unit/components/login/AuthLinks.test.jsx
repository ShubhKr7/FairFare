// @vitest-environment jsdom
// =============================================================================
// tests/unit/components/login/AuthLinks.test.jsx
// -----------------------------------------------------------------------------
// The "Create account" / "Forgot password?" links under the form.
// =============================================================================

import { describe, it, expect } from "vitest";
import React from "react";
import { render, screen } from "@testing-library/react";

// ---------------------------------------------------------------------------
// Module mocks — Link without a Router context
// ---------------------------------------------------------------------------
vi.mock("react-router-dom", () => ({
  Link: ({ children, to, ...rest }) =>
    React.createElement("a", { href: to, ...rest }, children),
}));

// ---------------------------------------------------------------------------
// Imports (after mocks are declared)
// ---------------------------------------------------------------------------
import { AuthLinks } from "../../../../src/components/login/AuthLinks";

// ---------------------------------------------------------------------------
// Suite
// ---------------------------------------------------------------------------
describe("AuthLinks", () => {
  it("renders a signup link targeting /sign-up", () => {
    render(<AuthLinks />);

    const signup = screen.getByText("Create account");
    expect(signup.closest("a")).toHaveAttribute("href", "/sign-up");
  });

  it("renders a forgot-password link targeting /forgot-password", () => {
    render(<AuthLinks />);

    const forgot = screen.getByText("Forgot password?");
    expect(forgot.closest("a")).toHaveAttribute("href", "/forgot-password");
  });
});
