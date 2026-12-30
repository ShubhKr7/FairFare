// @vitest-environment jsdom
// =============================================================================
// tests/unit/components/signup/LegalModal.test.jsx
// -----------------------------------------------------------------------------
// The legal-documents modal. All three sub-parts are mocked to data-testid
// elements so the test only asserts prop forwarding and the overlay close
// behaviour.
// =============================================================================

import { describe, it, expect, vi, beforeEach } from "vitest";
import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";

const captured = {
  header: null,
  content: null,
  footer: null,
};

vi.mock("../../../../src/components/signup/ModalHeader", () => ({
  ModalHeader: (props) => {
    captured.header = props;
    return React.createElement("div", { "data-testid": "modal-header" });
  },
}));

vi.mock("../../../../src/components/signup/ModalContent", () => ({
  ModalContent: (props) => {
    captured.content = props;
    return React.createElement("div", { "data-testid": "modal-content" });
  },
}));

vi.mock("../../../../src/components/signup/ModalFooter", () => ({
  ModalFooter: (props) => {
    captured.footer = props;
    return React.createElement(
      "button",
      { "data-testid": "modal-footer", onClick: props.onClose },
      "Close"
    );
  },
}));

import { LegalModal } from "../../../../src/components/signup/LegalModal";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
const makeProps = (overrides = {}) => ({
  activeModal: "terms",
  isSummarizing: false,
  showSummary: false,
  summaryTemplateIndex: 0,
  thinkingText: "",
  loadingDocs: false,
  privacyContent: null,
  termsContent: null,
  onSummarize: vi.fn(),
  onExitSummary: vi.fn(),
  onClose: vi.fn(),
  ...overrides,
});

const resetCaptured = () => {
  for (const key of Object.keys(captured)) captured[key] = null;
};

// ---------------------------------------------------------------------------
// Suite
// ---------------------------------------------------------------------------
describe("LegalModal", () => {
  beforeEach(resetCaptured);

  it("forwards the document and flow state to the header and content", () => {
    const onSummarize = vi.fn();
    const onExitSummary = vi.fn();
    const termsContent = { version: "v1" };
    const props = makeProps({ onSummarize, onExitSummary, termsContent });
    render(<LegalModal {...props} />);

    expect(captured.header).toEqual({
      activeModal: "terms",
      isSummarizing: false,
      showSummary: false,
      onSummarize,
      onClose: props.onClose,
    });
    expect(captured.content).toEqual({
      activeModal: "terms",
      isSummarizing: false,
      showSummary: false,
      summaryTemplateIndex: 0,
      thinkingText: "",
      loadingDocs: false,
      privacyContent: null,
      termsContent,
      onExitSummary,
    });
  });

  it("closes from the overlay click and from the footer button", () => {
    const onClose = vi.fn();
    const { container } = render(
      <LegalModal {...makeProps({ onClose })} />
    );

    // The overlay is the first child of the modal root (absolute inset-0).
    const overlay = container.firstElementChild.firstElementChild;
    expect(overlay.className).toContain("inset-0");
    fireEvent.click(overlay);
    expect(onClose).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByTestId("modal-footer"));
    expect(onClose).toHaveBeenCalledTimes(2);
    expect(captured.footer).toEqual({ onClose });
  });

  it("re-renders with new handlers without dropping forwarded props", () => {
    const onSummarize = vi.fn();
    const { rerender } = render(
      <LegalModal {...makeProps({ onSummarize })} />
    );
    const first = captured.header.onSummarize;

    const onSummarize2 = vi.fn();
    rerender(<LegalModal {...makeProps({ onSummarize: onSummarize2 })} />);

    expect(first).toBe(onSummarize);
    expect(captured.header.onSummarize).toBe(onSummarize2);
  });
});
