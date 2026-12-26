// @vitest-environment jsdom
// =============================================================================
// tests/unit/components/login/OrDivider.test.jsx
// -----------------------------------------------------------------------------
// The static "OR" divider between the sign-in form and the Google button.
// =============================================================================

import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { OrDivider } from "../../../../src/components/login/OrDivider";

describe("OrDivider", () => {
  it("renders the OR label between two rule lines", () => {
    const { container } = render(<OrDivider />);

    const label = screen.getByText("OR");
    expect(label).toBeInTheDocument();
    expect(label.className).toContain("uppercase");

    const rules = container.querySelectorAll(".border-t");
    expect(rules).toHaveLength(2);
  });
});
