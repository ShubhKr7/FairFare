// @vitest-environment jsdom
// =============================================================================
// tests/unit/components/referralSignUp/GoogleAuthButton.test.jsx
// -----------------------------------------------------------------------------
// Google sign-in CTA with the four-colour Google glyph.
// =============================================================================

import { describe, it, expect, vi } from "vitest";
import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";

import { GoogleAuthButton } from "../../../../src/components/referralSignUp/GoogleAuthButton";

describe("GoogleAuthButton", () => {
  it("renders the Google glyph and label, and forwards clicks when enabled", () => {
    const onClick = vi.fn();
    const { container } = render(
      <GoogleAuthButton onClick={onClick} disabled={false} />
    );

    expect(screen.getByText("Continue with Google")).toBeInTheDocument();
    // The four-coloured Google logo: 4 filled paths in one svg.
    expect(
      container.querySelectorAll("svg path[fill]").length
    ).toBe(4);

    const button = screen.getByRole("button", { name: "Continue with Google" });
    expect(button).not.toBeDisabled();
    expect(button).not.toHaveClass("opacity-50");

    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("is disabled and visually dimmed when disabled", () => {
    render(<GoogleAuthButton onClick={vi.fn()} disabled />);

    const button = screen.getByRole("button", { name: "Continue with Google" });
    expect(button).toBeDisabled();
    expect(button).toHaveClass("opacity-50");
    expect(button).toHaveClass("cursor-not-allowed");
  });
});
