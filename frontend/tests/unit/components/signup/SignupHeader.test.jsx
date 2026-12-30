// @vitest-environment jsdom
// =============================================================================
// tests/unit/components/signup/SignupHeader.test.jsx
// -----------------------------------------------------------------------------
// Card header: logo, "Create Account" title and subtitle.
// =============================================================================

import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";

import { SignupHeader } from "../../../../src/components/signup/SignupHeader";

describe("SignupHeader", () => {
  it("renders the logo, title and subtitle", () => {
    render(<SignupHeader />);

    expect(screen.getByRole("img", { name: "FairFare" })).toBeInTheDocument();

    expect(screen.getByRole("heading", { name: "Create Account" })).toBeInTheDocument();
    expect(
      screen.getByText("Join the future of social finance.")
    ).toBeInTheDocument();
  });
});
