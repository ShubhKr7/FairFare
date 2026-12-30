// @vitest-environment jsdom
// =============================================================================
// tests/unit/components/signup/AuthFooter.test.jsx
// -----------------------------------------------------------------------------
// "Already have an account? Log In" — the link target is asserted through a
// Link mock that surfaces `to` as href.
// =============================================================================

import { describe, it, expect } from "vitest";
import React from "react";
import { render, screen } from "@testing-library/react";

vi.mock("react-router-dom", () => ({
  Link: ({ children, to, ...rest }) =>
    React.createElement("a", { href: to, ...rest }, children),
}));

import { AuthFooter } from "../../../../src/components/signup/AuthFooter";

describe("AuthFooter", () => {
  it("renders the prompt and the Log In link to /log-in", () => {
    render(<AuthFooter />);

    expect(screen.getByText("Already have an account?")).toBeInTheDocument();

    const link = screen.getByRole("link", { name: "Log In" });
    expect(link).toHaveAttribute("href", "/log-in");
  });
});
