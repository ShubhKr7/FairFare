// @vitest-environment jsdom
// =============================================================================
// tests/unit/components/login/EmailField.test.jsx
// -----------------------------------------------------------------------------
// Controlled email input: label association, typing and value echo.
// =============================================================================

import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { EmailField } from "../../../../src/components/login/EmailField";

describe("EmailField", () => {
  it("renders the label bound to the email input", () => {
    render(<EmailField value="" onChange={() => {}} />);

    const input = screen.getByPlaceholderText("name@example.com");
    expect(input).toHaveAttribute("name", "email");
    expect(input).toHaveAttribute("type", "email");
    expect(
      screen.getByLabelText("Email", { exact: true })
    ).toBe(input);
  });

  it("echoes the controlled value and reports typed characters", () => {
    const onChange = vi.fn();
    const { rerender } = render(<EmailField value="" onChange={onChange} />);

    const input = screen.getByPlaceholderText("name@example.com");
    fireEvent.change(input, { target: { value: "user@example.com" } });

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith("user@example.com");

    rerender(<EmailField value="user@example.com" onChange={onChange} />);
    // Re-query: the framer-motion mock may remount the subtree on rerender.
    expect(screen.getByPlaceholderText("name@example.com")).toHaveValue(
      "user@example.com"
    );
  });
});
