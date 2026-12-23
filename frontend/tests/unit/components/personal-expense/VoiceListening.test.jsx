// =============================================================================
// frontend/tests/unit/components/personal-expense/VoiceListening.test.jsx
// Unit tests for the personal-expense VoiceListening component
// =============================================================================

// @vitest-environment jsdom

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import React from "react";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";

vi.mock("lucide-react", () => ({
  Mic: () => React.createElement("svg", { "data-testid": "mic-icon" }),
}));

vi.mock("react-hot-toast", () => ({
  default: { dismiss: vi.fn() },
}));

// Import after the mocks so `toast` is the mocked instance.
import toast from "react-hot-toast";
import {
  VoiceListening,
} from "../../../../src/components/personal-expense/VoiceListening";

describe("VoiceListening component (personal-expense)", () => {
  const makeProps = (overrides = {}) => ({
    isListening: true,
    recognitionRef: { current: null },
    setIsListening: vi.fn(),
    handleStopListening: vi.fn(),
    ...overrides,
  });

  beforeEach(() => {
    vi.clearAllMocks();
    toast.dismiss.mockClear?.();
  });
  afterEach(() => cleanup());

  it("renders nothing when not listening", () => {
    const { container } = render(<VoiceListening {...makeProps({ isListening: false })} />);
    expect(container.textContent).toBe("");
  });

  it("renders the listening UI with the mic, hint and buttons", () => {
    render(<VoiceListening {...makeProps()} />);
    expect(screen.getByTestId("mic-icon")).toBeInTheDocument();
    expect(screen.getByText("Listening...")).toBeInTheDocument();
    expect(screen.getByText(/Say "Groceries 500"/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /stop listening/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Cancel" })).toBeInTheDocument();
  });

  it("stops listening via the Stop Listening button", () => {
    const handleStopListening = vi.fn();
    render(<VoiceListening {...makeProps({ handleStopListening })} />);
    fireEvent.click(screen.getByRole("button", { name: /stop listening/i }));
    expect(handleStopListening).toHaveBeenCalledTimes(1);
  });

  it("cancels: aborts recognition, resets listening and dismisses the toast", () => {
    const abort = vi.fn();
    const setIsListening = vi.fn();
    render(
      <VoiceListening
        {...makeProps({ recognitionRef: { current: { abort } }, setIsListening })}
      />
    );
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(abort).toHaveBeenCalledTimes(1);
    expect(setIsListening).toHaveBeenCalledWith(false);
    expect(toast.dismiss).toHaveBeenCalledWith("voice-toast");
  });

  it("cancels when recognitionRef.current is absent (abort is skipped)", () => {
    const setIsListening = vi.fn();
    render(
      <VoiceListening
        {...makeProps({ recognitionRef: { current: null }, setIsListening })}
      />
    );
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(setIsListening).toHaveBeenCalledWith(false);
    expect(toast.dismiss).toHaveBeenCalledWith("voice-toast");
  });
});
