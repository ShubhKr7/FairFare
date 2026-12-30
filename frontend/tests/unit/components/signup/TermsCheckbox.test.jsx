// @vitest-environment jsdom
// =============================================================================
// tests/unit/components/signup/TermsCheckbox.test.jsx
// -----------------------------------------------------------------------------
// Terms & Privacy consent checkbox with linked access to both documents.
// =============================================================================

import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";

import { TermsCheckbox } from "../../../../src/components/signup/TermsCheckbox";

const makeProps = (overrides = {}) => ({
  agreed: false,
  onAgreeChange: vi.fn(),
  onOpenPrivacy: vi.fn(),
  onOpenTerms: vi.fn(),
  ...overrides,
});

describe("TermsCheckbox", () => {
  it("renders unchecked by default with the consent copy and both links", () => {
    render(<TermsCheckbox {...makeProps()} />);

    const checkbox = screen.getByRole("checkbox");
    expect(checkbox).toHaveAttribute("id", "terms");
    expect(checkbox).not.toBeChecked();
    expect(
      screen.getByText(/By creating an account, I agree to the/)
    ).toBeInTheDocument();
    expect(screen.getByText("Privacy Policy")).toBeInTheDocument();
    expect(screen.getByText("Terms & Conditions")).toBeInTheDocument();
  });

  it("renders checked when agreed is true", () => {
    render(<TermsCheckbox {...makeProps({ agreed: true })} />);

    expect(screen.getByRole("checkbox")).toBeChecked();
  });

  it("reports the new checked state through onAgreeChange", () => {
    const onAgreeChange = vi.fn();
    render(<TermsCheckbox {...makeProps({ onAgreeChange })} />);

    fireEvent.click(screen.getByRole("checkbox"));
    expect(onAgreeChange).toHaveBeenCalledTimes(1);
    expect(onAgreeChange).toHaveBeenCalledWith(true);
  });

  it("opens the linked documents", () => {
    const onOpenPrivacy = vi.fn();
    const onOpenTerms = vi.fn();
    render(<TermsCheckbox {...makeProps({ onOpenPrivacy, onOpenTerms })} />);

    fireEvent.click(screen.getByRole("button", { name: "Privacy Policy" }));
    expect(onOpenPrivacy).toHaveBeenCalledTimes(1);

    fireEvent.click(
      screen.getByRole("button", { name: "Terms & Conditions" })
    );
    expect(onOpenTerms).toHaveBeenCalledTimes(1);
  });
});
