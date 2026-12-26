// @vitest-environment jsdom
// =============================================================================
// tests/unit/components/login/LoginSubmitButton.test.jsx
// -----------------------------------------------------------------------------
// Primary submit button: enabled "Sign In" state vs disabled "Authenticating..."
// state.
// =============================================================================

import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { LoginSubmitButton } from "../../../../src/components/login/LoginSubmitButton";

describe("LoginSubmitButton", () => {
  it("renders an enabled Sign In button when not loading", () => {
    render(<LoginSubmitButton loading={false} />);

    const button = screen.getByRole("button", { name: "Sign In" });
    expect(button).toBeEnabled();
    expect(button).toHaveAttribute("type", "submit");
    expect(button.className).toContain("bg-white");
  });

  it("renders a disabled Authenticating... button while loading", () => {
    render(<LoginSubmitButton loading />);

    const button = screen.getByRole("button", {
      name: "Authenticating...",
    });
    expect(button).toBeDisabled();
    expect(button.className).toContain("cursor-wait");
    expect(screen.queryByText("Sign In")).toBeNull();
  });
});
