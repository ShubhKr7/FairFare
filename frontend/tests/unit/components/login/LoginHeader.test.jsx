// @vitest-environment jsdom
// =============================================================================
// tests/unit/components/login/LoginHeader.test.jsx
// -----------------------------------------------------------------------------
// Purely presentational: logo, "Welcome Back" title and subtitle.
// =============================================================================

import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { LoginHeader } from "../../../../src/components/login/LoginHeader";

describe("LoginHeader", () => {
  it("renders the logo image with its alt text", () => {
    render(<LoginHeader />);

    const logo = screen.getByAltText("FairFare");
    expect(logo).toBeInTheDocument();
    expect(logo).toHaveAttribute("src");
  });

  it("renders the heading and the credential subtitle", () => {
    render(<LoginHeader />);

    expect(screen.getByRole("heading", { name: "Welcome Back" })).toBeInTheDocument();
    expect(
      screen.getByText("Enter your credentials to access the vault.")
    ).toBeInTheDocument();
  });
});
