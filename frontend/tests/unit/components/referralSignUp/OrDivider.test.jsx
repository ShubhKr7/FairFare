// @vitest-environment jsdom
// =============================================================================
// tests/unit/components/referralSignUp/OrDivider.test.jsx
// -----------------------------------------------------------------------------
// The "OR" divider between the OTP form and the Google button.
// =============================================================================

import { describe, it, expect } from "vitest";
import { render } from "@testing-library/react";
import { OrDivider } from "../../../../src/components/referralSignUp/OrDivider";

describe("OrDivider", () => {
  it("renders the OR label at full opacity by default", () => {
    const { container, getByText } = render(<OrDivider />);

    expect(getByText("OR")).toBeInTheDocument();
    expect(container.firstChild).not.toHaveClass("opacity-30");
    expect(container.firstChild).not.toHaveClass("pointer-events-none");
  });

  it("greys out and disables interaction when dimmed", () => {
    const { container, getByText } = render(<OrDivider dimmed />);

    expect(getByText("OR")).toBeInTheDocument();
    expect(container.firstChild).toHaveClass("opacity-30");
    expect(container.firstChild).toHaveClass("pointer-events-none");
    expect(container.firstChild).toHaveClass("grayscale");
  });
});
