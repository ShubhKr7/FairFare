// @vitest-environment jsdom
// =============================================================================
// tests/unit/components/referralSignUp/SignUpHeader.test.jsx
// -----------------------------------------------------------------------------
// Card header: logo, title and tagline.
// =============================================================================

import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { SignUpHeader } from "../../../../src/components/referralSignUp/SignUpHeader";

describe("SignUpHeader", () => {
  it("renders the logo, the title and the tagline", () => {
    render(<SignUpHeader />);

    expect(screen.getByRole("img", { name: "FairFare" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "Create Account"
    );
    expect(
      screen.getByText("Join the future of social finance.")
    ).toBeInTheDocument();
  });
});
