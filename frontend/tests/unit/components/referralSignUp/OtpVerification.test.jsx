// @vitest-environment jsdom
// =============================================================================
// tests/unit/components/referralSignUp/OtpVerification.test.jsx
// -----------------------------------------------------------------------------
// Step 2 panel: "Verification Code Sent" status plus the 6-digit OTP input.
// =============================================================================

import { describe, it, expect, vi } from "vitest";
import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";

import { OtpVerification } from "../../../../src/components/referralSignUp/OtpVerification";

describe("OtpVerification", () => {
  it("shows the sent-code status and renders the OTP input with the given value", () => {
    render(<OtpVerification otp="123456" onOtpChange={vi.fn()} />);

    expect(
      screen.getByText("Verification Code Sent")
    ).toBeInTheDocument();
    expect(screen.getByText("Enter OTP")).toBeInTheDocument();

    const input = screen.getByPlaceholderText("• • • • • •");
    expect(input).toHaveValue("123456");
    expect(input).toHaveAttribute("maxLength", "6");
    expect(input).toHaveAttribute("type", "text");
    expect(input).toHaveFocus();
  });

  it("forwards changes to onOtpChange", async () => {
    const onOtpChange = vi.fn();
    render(<OtpVerification otp="" onOtpChange={onOtpChange} />);

    const input = screen.getByPlaceholderText("• • • • • •");
    await userEvent.type(input, "246");

    // Three characters typed → three onChange calls, one per keystroke.
    expect(onOtpChange).toHaveBeenCalledTimes(3);
  });
});
