// @vitest-environment jsdom
// =============================================================================
// tests/unit/components/signup/SubmitButton.test.jsx
// -----------------------------------------------------------------------------
// The primary CTA. Three label states: idle, processing (disabled) and
// post-OTP "verify & complete".
// =============================================================================

import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";

import { SubmitButton } from "../../../../src/components/signup/SubmitButton";

describe("SubmitButton", () => {
  it("shows the idle label and fires onClick", () => {
    const onClick = vi.fn();
    render(<SubmitButton onClick={onClick} loading={false} otpSent={false} />);

    const button = screen.getByRole("button");
    expect(button).toHaveTextContent("Send Verification Code");
    expect(button).not.toBeDisabled();

    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("shows the verify label once the OTP has been sent", () => {
    render(<SubmitButton onClick={vi.fn()} loading={false} otpSent />);

    const button = screen.getByRole("button");
    expect(button).toHaveTextContent("Verify & Complete");
    expect(button).not.toBeDisabled();
  });

  it("shows the processing label and disables while loading", () => {
    render(<SubmitButton onClick={vi.fn()} loading otpSent />);

    const button = screen.getByRole("button");
    expect(button).toHaveTextContent("Processing...");
    expect(button).toBeDisabled();
  });
});
