// @vitest-environment jsdom
// =============================================================================
// tests/unit/components/signup/ModalHeader.test.jsx
// -----------------------------------------------------------------------------
// Modal header: document title, the "Summarize with AI" trigger (hidden
// while the AI flow is active) and the close button. FaMagic comes from
// the global react-icons stub.
// =============================================================================

import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";

import { ModalHeader } from "../../../../src/components/signup/ModalHeader";

const makeProps = (overrides = {}) => ({
  activeModal: "terms",
  isSummarizing: false,
  showSummary: false,
  onSummarize: vi.fn(),
  onClose: vi.fn(),
  ...overrides,
});

describe("ModalHeader", () => {
  it("titles the modal after the open document", () => {
    const { rerender } = render(
      <ModalHeader {...makeProps({ activeModal: "terms" })} />
    );
    expect(
      screen.getByRole("heading", { name: "Terms & Conditions" })
    ).toBeInTheDocument();

    rerender(<ModalHeader {...makeProps({ activeModal: "privacy" })} />);
    expect(screen.getByRole("heading", { name: "Privacy Policy" })).toBeInTheDocument();
  });

  it("offers the summarize trigger when the AI flow is idle", () => {
    const onSummarize = vi.fn();
    const { container } = render(
      <ModalHeader {...makeProps({ onSummarize })} />
    );

    const button = screen.getByText("Summarize with AI");
    expect(button).toBeInTheDocument();
    expect(container.querySelector('[data-testid="fa-magic-icon"]')).not.toBeNull();

    fireEvent.click(button);
    expect(onSummarize).toHaveBeenCalledTimes(1);
  });

  it.each([
    [{ isSummarizing: true, showSummary: false }, "while summarizing"],
    [{ isSummarizing: false, showSummary: true }, "while showing the summary"],
  ])("hides the summarize trigger %s", (flagOverrides) => {
    render(<ModalHeader {...makeProps(flagOverrides)} />);

    expect(screen.queryByText("Summarize with AI")).toBeNull();
  });

  it("closes the modal from the X button", () => {
    const onClose = vi.fn();
    const { container } = render(
      <ModalHeader {...makeProps({ onClose })} />
    );

    // The close button is the last button in the header and carries an svg.
    const buttons = container.querySelectorAll("button");
    const closeButton = buttons[buttons.length - 1];
    expect(closeButton.querySelector("svg")).not.toBeNull();

    fireEvent.click(closeButton);
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
