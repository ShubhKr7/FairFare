// @vitest-environment jsdom
// =============================================================================
// tests/unit/components/signup/ModalContent.test.jsx
// -----------------------------------------------------------------------------
// Body of the legal modal: AI-processing spinner, the random AI summary
// templates (with the "View Full Legal Text" escape hatch), and the fetched
// document view (loading spinner / rendered markdown / empty state).
// =============================================================================

import { describe, it, expect, vi } from "vitest";
import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";

vi.mock("react-markdown", () => ({
  default: ({ children }) =>
    React.createElement("div", { "data-testid": "react-markdown" }, children),
}));

import { ModalContent } from "../../../../src/components/signup/ModalContent";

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
  onExitSummary: vi.fn(),
  ...overrides,
});

const TERMS_DOC = {
  version: "v2.1",
  updatedAt: "2024-05-04T03:02:01.000Z",
  content: "The terms markdown body",
};

const PRIVACY_DOC = {
  version: "v1.0",
  updatedAt: "2024-05-04T03:02:01.000Z",
  content: "The privacy markdown body",
};

// ---------------------------------------------------------------------------
// Suite
// ---------------------------------------------------------------------------
describe("ModalContent", () => {
  describe("AI processing view", () => {
    it("shows the robot, the heading and the current thinking text", () => {
      const { container } = render(
        <ModalContent
          {...makeProps({
            isSummarizing: true,
            thinkingText: "Extracting key points...",
          })}
        />
      );

      expect(screen.getByText("AI Processing")).toBeInTheDocument();
      expect(
        screen.getByText("Extracting key points...")
      ).toBeInTheDocument();
      expect(
        container.querySelector('[data-testid="fa-robot-icon"]')
      ).not.toBeNull();
    });

    it("takes priority over the summary and the document views", () => {
      const { container } = render(
        <ModalContent
          {...makeProps({
            isSummarizing: true,
            showSummary: true,
            termsContent: TERMS_DOC,
          })}
        />
      );

      expect(screen.getByText("AI Processing")).toBeInTheDocument();
      expect(screen.queryByTestId("react-markdown")).toBeNull();
      expect(
        container.querySelector('[data-testid="fa-robot-icon"]')
      ).not.toBeNull();
    });
  });

  describe("AI summary view", () => {
    it("renders the terms template selected by the index", () => {
      const { container, rerender } = render(
        <ModalContent
          {...makeProps({
            activeModal: "terms",
            showSummary: true,
            summaryTemplateIndex: 0,
          })}
        />
      );

      expect(
        screen.getByText("AI Summary: Short Version")
      ).toBeInTheDocument();
      expect(
        screen.getByText(/By using FairFare, users agree to follow the platform/)
      ).toBeInTheDocument();
      expect(
        container.querySelector('[data-testid="fa-magic-icon"]')
      ).not.toBeNull();

      // index 1 swaps to the robot-headed template.
      rerender(
        <ModalContent
          {...makeProps({
            activeModal: "terms",
            showSummary: true,
            summaryTemplateIndex: 1,
          })}
        />
      );
      expect(
        screen.getByText("AI Summary: User-Friendly Version")
      ).toBeInTheDocument();
      expect(
        container.querySelector('[data-testid="fa-robot-icon"]')
      ).not.toBeNull();
    });

    it("renders the privacy template instead when the privacy modal is open", () => {
      const { container } = render(
        <ModalContent
          {...makeProps({
            activeModal: "privacy",
            showSummary: true,
            summaryTemplateIndex: 2,
          })}
        />
      );

      expect(
        screen.getByText(/FairFare collects personal, transactional, and technical data/)
      ).toBeInTheDocument();
      expect(
        container.querySelector('[data-testid="fa-magic-icon"]')
      ).not.toBeNull();
    });

    it("offers the escape hatch back to the full legal text", () => {
      const onExitSummary = vi.fn();
      render(
        <ModalContent
          {...makeProps({
            activeModal: "terms",
            showSummary: true,
            onExitSummary,
          })}
        />
      );

      const button = screen.getByText("View Full Legal Text");
      fireEvent.click(button);
      expect(onExitSummary).toHaveBeenCalledTimes(1);
    });
  });

  describe("fetched-document view", () => {
    it("shows the spinner while the documents are loading", () => {
      const { container } = render(
        <ModalContent
          {...makeProps({ loadingDocs: true, termsContent: TERMS_DOC })}
        />
      );

      const spinner = container.querySelector(".animate-spin");
      expect(spinner).not.toBeNull();
      expect(screen.queryByTestId("react-markdown")).toBeNull();
    });

    it("renders the terms document with its version line and markdown body", () => {
      const { container } = render(
        <ModalContent
          {...makeProps({ termsContent: TERMS_DOC })}
        />
      );

      const versionLine = screen.getByText(
        /Version: v2.1 \| Last updated:/
      );
      expect(versionLine).toBeInTheDocument();

      const markdown = screen.getByTestId("react-markdown");
      expect(markdown).toHaveTextContent(TERMS_DOC.content);
      expect(
        container.querySelector(".prose")
      ).not.toBeNull();
    });

    it("renders the privacy document when the privacy modal is open", () => {
      const { container } = render(
        <ModalContent
          {...makeProps({
            activeModal: "privacy",
            privacyContent: PRIVACY_DOC,
          })}
        />
      );

      expect(
        screen.getByText(/Version: v1.0 \| Last updated:/)
      ).toBeInTheDocument();
      expect(
        screen.getByTestId("react-markdown")
      ).toHaveTextContent(PRIVACY_DOC.content);
    });

    it("falls back to the empty label when no document arrived", () => {
      const { rerender } = render(<ModalContent {...makeProps()} />);

      expect(
        screen.getByText("No Terms & Conditions available")
      ).toBeInTheDocument();

      rerender(
        <ModalContent
          {...makeProps({
            activeModal: "privacy",
            termsContent: undefined,
          })}
        />
      );
      expect(
        screen.getByText("No Privacy Policy available")
      ).toBeInTheDocument();
    });
  });
});
