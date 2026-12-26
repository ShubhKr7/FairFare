// @vitest-environment jsdom
// =============================================================================
// tests/unit/components/login/GoogleAuthButton.test.jsx
// -----------------------------------------------------------------------------
// The "Continue with Google" button: click passthrough and the enabled vs
// disabled visual states.
// =============================================================================

import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { GoogleAuthButton } from "../../../../src/components/login/GoogleAuthButton";

describe("GoogleAuthButton", () => {
  it("fires the onClick handler when enabled", () => {
    const onClick = vi.fn();
    render(<GoogleAuthButton onClick={onClick} disabled={false} />);

    const button = screen.getByRole("button", {
      name: "Continue with Google",
    });
    expect(button).toBeEnabled();

    fireEvent.click(button);

    expect(onClick).toHaveBeenCalledTimes(1);
    expect(button.className).toContain("hover:-translate-y-0.5");
    expect(button.className).not.toContain("cursor-not-allowed");
  });

  it("is disabled with the dimmed visual state while loading", () => {
    const onClick = vi.fn();
    render(<GoogleAuthButton onClick={onClick} disabled />);

    const button = screen.getByRole("button", {
      name: "Continue with Google",
    });
    expect(button).toBeDisabled();

    fireEvent.click(button);

    expect(onClick).not.toHaveBeenCalled();
    expect(button.className).toContain("opacity-50");
    expect(button.className).toContain("cursor-not-allowed");
    expect(button.className).not.toContain("hover:-translate-y-0.5");
  });
});
