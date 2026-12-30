// @vitest-environment jsdom
// =============================================================================
// tests/unit/components/signup/GoogleAuthButton.test.jsx
// -----------------------------------------------------------------------------
// "Continue with Google" button — the disabled branch dims the button.
// =============================================================================

import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";

import { GoogleAuthButton } from "../../../../src/components/signup/GoogleAuthButton";

describe("GoogleAuthButton", () => {
  const onClick = vi.fn();

  it("renders the Google wordmark and fires onClick", () => {
    const { container } = render(
      <GoogleAuthButton onClick={onClick} disabled={false} />
    );

    const button = screen.getByRole("button");
    expect(button).not.toBeDisabled();
    expect(button).toHaveTextContent("Continue with Google");
    // The four Google SVG paths.
    expect(container.querySelectorAll("svg path")).toHaveLength(4);

    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("is disabled and dimmed when disabled", () => {
    render(<GoogleAuthButton onClick={onClick} disabled />);

    const button = screen.getByRole("button");
    expect(button).toBeDisabled();
    expect(button.className).toContain("opacity-50");
    expect(button.className).toContain("cursor-not-allowed");
    expect(button.className).not.toContain("hover:-translate-y-0.5");
  });
});
