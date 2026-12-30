// @vitest-environment jsdom
// =============================================================================
// tests/unit/components/referralSignUp/TermsCheckbox.test.jsx
// -----------------------------------------------------------------------------
// Terms & Privacy consent checkbox. `onTermsToggle` is optional (optional
// call), so the absent-prop branch is exercised too.
// =============================================================================

import { describe, it, expect, vi } from "vitest";
import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";

import { TermsCheckbox } from "../../../../src/components/referralSignUp/TermsCheckbox";

describe("TermsCheckbox", () => {
  it("renders unchecked by default with the consent copy", () => {
    render(<TermsCheckbox agreed={false} onTermsToggle={vi.fn()} />);

    const checkbox = screen.getByRole("checkbox", {
      name: /By creating an account, I agree to the/i,
    });
    expect(checkbox).not.toBeChecked();
    expect(
      screen.getByText("Privacy Policy")
    ).toBeInTheDocument();
    expect(screen.getByText("Terms & Conditions")).toBeInTheDocument();
  });

  it("renders checked when agreed is true", () => {
    render(<TermsCheckbox agreed onTermsToggle={vi.fn()} />);

    expect(screen.getByRole("checkbox")).toBeChecked();
  });

  it("reports the new checked state through onTermsToggle", () => {
    const onTermsToggle = vi.fn();
    render(<TermsCheckbox agreed={false} onTermsToggle={onTermsToggle} />);

    const checkbox = screen.getByRole("checkbox");
    fireEvent.click(checkbox);
    expect(onTermsToggle).toHaveBeenCalledWith(true);
    expect(onTermsToggle).toHaveBeenCalledTimes(1);
  });

  it("does not throw when onTermsToggle is omitted", () => {
    render(<TermsCheckbox agreed onTermsToggle={undefined} />);

    // Toggling with no handler is a no-op, not an error.
    fireEvent.click(screen.getByRole("checkbox"));
    expect(screen.getByRole("checkbox")).toBeInTheDocument();
  });

  it("is disabled when disabled", () => {
    render(<TermsCheckbox agreed={false} onTermsToggle={vi.fn()} disabled />);

    expect(screen.getByRole("checkbox")).toBeDisabled();
  });
});
