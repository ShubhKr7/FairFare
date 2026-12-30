// @vitest-environment jsdom
// =============================================================================
// tests/unit/components/referralSignUp/PrimaryActionButton.test.jsx
// -----------------------------------------------------------------------------
// The one primary CTA; label/disabled state flips between the two steps.
// =============================================================================

import { describe, it, expect, vi } from "vitest";
import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";

import { PrimaryActionButton } from "../../../../src/components/referralSignUp/PrimaryActionButton";

describe("PrimaryActionButton", () => {
  it("reads 'Send Verification Code' in the default step and forwards clicks", () => {
    const onClick = vi.fn();
    render(<PrimaryActionButton onClick={onClick} loading={false} otpSent={false} />);

    const button = screen.getByRole("button", { name: "Send Verification Code" });
    expect(button).not.toBeDisabled();

    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("reads 'Verify & Complete' once the OTP has been sent", () => {
    render(
      <PrimaryActionButton onClick={vi.fn()} loading={false} otpSent />
    );

    expect(screen.getByRole("button", { name: "Verify & Complete" })).not.toBeDisabled();
  });

  it("reads 'Processing...' and is disabled while loading", () => {
    render(
      <PrimaryActionButton onClick={vi.fn()} loading otpSent />
    );

    const button = screen.getByRole("button", { name: "Processing..." });
    expect(button).toBeDisabled();
  });
});
