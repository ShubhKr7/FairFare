// @vitest-environment jsdom
// =============================================================================
// tests/unit/components/referralSignUp/AuthFooter.test.jsx
// -----------------------------------------------------------------------------
// The "Already have an account? Log In" footer link.
// =============================================================================

import { describe, it, expect, vi } from "vitest";
import React from "react";
import { render, screen } from "@testing-library/react";

vi.mock("react-router-dom", () => ({
  Link: ({ children, to, ...rest }) =>
    React.createElement("a", { href: to, ...rest }, children),
}));

import { AuthFooter } from "../../../../src/components/referralSignUp/AuthFooter";

describe("AuthFooter", () => {
  it("renders the prompt text and the log-in link", () => {
    render(<AuthFooter />);

    expect(screen.getByText(/Already have an account/i)).toBeInTheDocument();
    const link = screen.getByRole("link", { name: "Log In" });
    expect(link).toHaveAttribute("href", "/log-in");
  });
});
