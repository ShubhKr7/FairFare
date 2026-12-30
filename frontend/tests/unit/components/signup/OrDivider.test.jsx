// @vitest-environment jsdom
// =============================================================================
// tests/unit/components/signup/OrDivider.test.jsx
// -----------------------------------------------------------------------------
// "OR" divider between the form and the Google button; dims once the OTP
// flow takes over.
// =============================================================================

import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";

import { OrDivider } from "../../../../src/components/signup/OrDivider";

describe("OrDivider", () => {
  it("renders fully visible when not dimmed", () => {
    const { container } = render(<OrDivider dimmed={false} />);

    const root = container.firstElementChild;
    expect(screen.getByText("OR")).toBeInTheDocument();
    expect(root.className).toContain("opacity-100");
    expect(root.className).not.toContain("pointer-events-none");
  });

  it("dims out and stops receiving events when dimmed", () => {
    const { container } = render(<OrDivider dimmed />);

    const root = container.firstElementChild;
    expect(root.className).toContain("opacity-30");
    expect(root.className).toContain("pointer-events-none");
    expect(root.className).toContain("grayscale");
  });
});
