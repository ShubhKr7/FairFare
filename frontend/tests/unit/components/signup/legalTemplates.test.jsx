// @vitest-environment jsdom
// =============================================================================
// tests/unit/components/signup/legalTemplates.test.jsx
// -----------------------------------------------------------------------------
// The six AI summary templates are pure JSX data. Every template renders to
// a keyed wrapper div with the version heading and one body paragraph; the
// global react-icons stub supplies the FaRobot / FaMagic icons.
// =============================================================================

import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";

import {
  PRIVACY_TEMPLATES,
  TERMS_TEMPLATES,
} from "../../../../src/components/signup/legalTemplates";

const renderTemplate = (template) => render(template);

describe("legalTemplates", () => {
  describe("PRIVACY_TEMPLATES", () => {
    it("exposes three keyed templates, one per version", () => {
      expect(PRIVACY_TEMPLATES).toHaveLength(3);
      PRIVACY_TEMPLATES.forEach((template, index) => {
        expect(template.key).toBe(`p${index + 1}`);
        expect(template.type).toBe("div");
      });
    });

    it.each([
      [0, "AI Summary: Short Version"],
      [1, "AI Summary: User-Friendly Version"],
      [2, "AI Summary: Compact Legal Version"],
    ])("renders the %i template with its heading and body", (index, heading) => {
      const { container, unmount } = renderTemplate(PRIVACY_TEMPLATES[index]);

      expect(screen.getByText(heading)).toBeInTheDocument();
      // The stubbed icon + exactly one body paragraph.
      expect(container.querySelector("svg")).not.toBeNull();
      const paragraphs = container.querySelectorAll("p");
      expect(paragraphs).toHaveLength(1);
      expect(paragraphs[0].textContent).toMatch(/^FairFare/);

      unmount();
    });

    it("marks the user-friendly template with the robot icon", () => {
      const { container, unmount } = renderTemplate(PRIVACY_TEMPLATES[1]);

      expect(
        container.querySelector('[data-testid="fa-robot-icon"]')
      ).not.toBeNull();
      unmount();
    });
  });

  describe("TERMS_TEMPLATES", () => {
    it("exposes three keyed templates, one per version", () => {
      expect(TERMS_TEMPLATES).toHaveLength(3);
      TERMS_TEMPLATES.forEach((template, index) => {
        expect(template.key).toBe(`t${index + 1}`);
        expect(template.type).toBe("div");
      });
    });

    it.each([
      [0, "AI Summary: Short Version"],
      [1, "AI Summary: User-Friendly Version"],
      [2, "AI Summary: Compact Legal Version"],
    ])("renders the %i template with its heading and body", (index, heading) => {
      const { container, unmount } = renderTemplate(TERMS_TEMPLATES[index]);

      expect(screen.getByText(heading)).toBeInTheDocument();
      expect(container.querySelector("svg")).not.toBeNull();
      const paragraphs = container.querySelectorAll("p");
      expect(paragraphs).toHaveLength(1);

      unmount();
    });

    it("marks the user-friendly template with the robot icon", () => {
      const { container, unmount } = renderTemplate(TERMS_TEMPLATES[1]);

      expect(
        container.querySelector('[data-testid="fa-robot-icon"]')
      ).not.toBeNull();
      unmount();
    });
  });
});
