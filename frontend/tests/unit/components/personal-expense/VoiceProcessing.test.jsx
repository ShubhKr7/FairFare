// =============================================================================
// frontend/tests/unit/components/personal-expense/VoiceProcessing.test.jsx
// Unit tests for the personal-expense VoiceProcessing component
// =============================================================================

// @vitest-environment jsdom

import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";

import {
  VoiceProcessing,
} from "../../../../src/components/personal-expense/VoiceProcessing";

describe("VoiceProcessing component (personal-expense)", () => {
  afterEach(() => cleanup());

  it("renders nothing when not processing", () => {
    const { container } = render(<VoiceProcessing isProcessingVoice={false} />);
    expect(container.textContent).toBe("");
  });

  it("shows the processing overlay when processing", () => {
    render(<VoiceProcessing isProcessingVoice={true} />);
    expect(screen.getByText("Processing... 🤖")).toBeInTheDocument();
    expect(
      screen.getByText("Decoding your expense details.")
    ).toBeInTheDocument();
  });
});
