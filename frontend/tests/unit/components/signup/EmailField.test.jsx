// @vitest-environment jsdom
// =============================================================================
// tests/unit/components/signup/EmailField.test.jsx
// -----------------------------------------------------------------------------
// Controlled email input — trims the value before it reaches the handler.
// =============================================================================

import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";

import { EmailField } from "../../../../src/components/signup/EmailField";

describe("EmailField", () => {
  it("renders the label and a type=email input with the controlled value", () => {
    const onChange = vi.fn();
    render(<EmailField value="john@example.com" onChange={onChange} />);

    const input = screen.getByRole("textbox");
    expect(input).toHaveValue("john@example.com");
    expect(input).toHaveAttribute("type", "email");
    expect(input).toHaveAttribute("placeholder", "name@example.com");
    expect(input.previousElementSibling).toHaveTextContent("Email");
  });

  it("trims the typed value before reporting it", () => {
    const onChange = vi.fn();
    render(<EmailField value="" onChange={onChange} />);

    fireEvent.change(screen.getByRole("textbox"), {
      target: { value: "  a@b.com  " },
    });

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith("a@b.com");
  });
});
