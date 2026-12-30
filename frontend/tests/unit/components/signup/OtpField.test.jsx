// @vitest-environment jsdom
// =============================================================================
// tests/unit/components/signup/OtpField.test.jsx
// -----------------------------------------------------------------------------
// The OTP entry section, shown only after the code was sent. Note: unlike
// the other fields, its onChange handler does NOT trim.
// =============================================================================

import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";

import { OtpField } from "../../../../src/components/signup/OtpField";

describe("OtpField", () => {
  it("renders the sent-code indicator and the autofocused OTP input", () => {
    const onChange = vi.fn();
    render(<OtpField value="" onChange={onChange} />);

    expect(screen.getByText("Verification Code Sent")).toBeInTheDocument();
    expect(screen.getByText("Enter OTP")).toBeInTheDocument();

    const input = screen.getByRole("textbox");
    expect(input).toHaveAttribute("placeholder", "• • • • • •");
    expect(input).toHaveFocus();
  });

  it("reports the raw (untrimmed) value", () => {
    const onChange = vi.fn();
    render(<OtpField value="12" onChange={onChange} />);

    const input = screen.getByRole("textbox");
    expect(input).toHaveValue("12");

    fireEvent.change(input, { target: { value: "123 4" } });
    expect(onChange).toHaveBeenCalledWith("123 4");
  });
});
