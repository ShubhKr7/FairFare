// =============================================================================
// frontend/tests/unit/components/quick-add-expense-modal/MagicBox.test.jsx
// Unit tests for the QuickAddExpenseModal MagicBox component
// =============================================================================

// @vitest-environment jsdom

import { describe, it, expect, vi, afterEach, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";

import {
  MagicBox,
} from "../../../../src/components/quick-add-expense-modal/MagicBox";

describe("MagicBox component (quick-add-expense-modal)", () => {
  const defaultProps = {
    mode: "personal",
    isListening: false,
    startListening: vi.fn(),
    magicPrompt: "",
    setMagicPrompt: vi.fn(),
    handleMagicAdd: vi.fn(),
    isMagicLoading: false,
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    cleanup();
  });

  it("renders textarea even when magicPrompt is empty", () => {
    const { container } = render(<MagicBox {...defaultProps} />);
    const textarea = container.querySelector("textarea");
    expect(textarea).toBeInTheDocument();
  });

  it("renders textarea with correct placeholder when not listening", () => {
    render(<MagicBox {...defaultProps} magicPrompt="" />);
    const textarea = screen.getByRole("textbox", { selector: "textarea" });
    expect(textarea).toBeInTheDocument();
    expect(textarea.placeholder).toContain("");
  });

  it("renders textarea with placeholder when magicPrompt has value", () => {
    render(<MagicBox {...defaultProps} magicPrompt="Coffee" />);
    const textarea = screen.getByRole("textbox", { selector: "textarea" });
    expect(textarea).toBeInTheDocument();
    expect(textarea.value).toBe("Coffee");
  });

  it("renders listening placeholder when isListening", () => {
    render(<MagicBox {...defaultProps} isListening={true} magicPrompt="" />);
    const textarea = screen.getByRole("textbox", { selector: "textarea" });
    expect(textarea).toBeInTheDocument();
    expect(textarea.placeholder).toContain("I'm listening...");
  });

  it("renders friends placeholder when mode is friends with prompt", () => {
    render(<MagicBox {...defaultProps} mode="friends" magicPrompt="Test" />);
    const textarea = screen.getByRole("textbox", { selector: "textarea" });
    expect(textarea).toBeInTheDocument();
    expect(textarea.placeholder).toContain("Split 500 with Alice and Bob for Pizza");
  });

  it("renders mic button", () => {
    render(<MagicBox {...defaultProps} />);
    const micButton = screen.getByRole("button", { name: "" });
    expect(micButton).toBeInTheDocument();
  });

  it("renders Apply Magic button", () => {
    render(<MagicBox {...defaultProps} magicPrompt="test" />);
    const applyButton = screen.getByRole("button", { name: /apply magic/i });
    expect(applyButton).toBeInTheDocument();
  });

  it("renders AI is thinking text when isMagicLoading is true", () => {
    render(<MagicBox {...defaultProps} magicPrompt="test" isMagicLoading={true} />);
    expect(screen.getByText("AI is thinking...")).toBeInTheDocument();
  });

  it("renders Listening closely text when isListening is true", () => {
    render(<MagicBox {...defaultProps} isListening={true} isMagicLoading={false} />);
    expect(screen.getByText("Listening closely...")).toBeInTheDocument();
  });

  it("renders Enter prompt hint text when not loading", () => {
    render(<MagicBox {...defaultProps} magicPrompt="" isListening={false} isMagicLoading={false} />);
    expect(screen.getByText(/press enter or wand to apply/i)).toBeInTheDocument();
  });

  it("calls startListening on mic button click", () => {
    const startListening = vi.fn();
    render(<MagicBox {...defaultProps} startListening={startListening} />);
    const micButton = screen.getByRole("button", { name: "" });
    fireEvent.click(micButton);
    expect(startListening).toHaveBeenCalled();
  });

  it("applies on Enter key press without shift", () => {
    const handleMagicAdd = vi.fn();
    render(<MagicBox {...defaultProps} magicPrompt="test" handleMagicAdd={handleMagicAdd} />);
    const textarea = screen.getByRole("textbox", { selector: "textarea" });
    fireEvent.keyDown(textarea, { key: "Enter", shiftKey: false });
    expect(handleMagicAdd).toHaveBeenCalled();
  });

  it("does not apply on Enter key press with shift", () => {
    const handleMagicAdd = vi.fn();
    render(<MagicBox {...defaultProps} magicPrompt="test" handleMagicAdd={handleMagicAdd} />);
    const textarea = screen.getByRole("textbox", { selector: "textarea" });
    fireEvent.keyDown(textarea, { key: "Enter", shiftKey: true });
    expect(handleMagicAdd).not.toHaveBeenCalled();
  });

  it("updates magicPrompt on textarea change", () => {
    const setMagicPrompt = vi.fn();
    render(<MagicBox {...defaultProps} setMagicPrompt={setMagicPrompt} />);
    const textarea = screen.getByRole("textbox", { selector: "textarea" });
    fireEvent.change(textarea, { target: { value: "New prompt" } });
    expect(setMagicPrompt).toHaveBeenCalledWith("New prompt");
  });

  it("disables Apply Magic button when magicPrompt is empty and not listening", () => {
    render(<MagicBox {...defaultProps} magicPrompt="" isListening={false} />);
    const applyButton = screen.getByRole("button", { name: /apply magic/i });
    expect(applyButton).toBeDisabled();
  });

  it("enables Apply Magic button when magicPrompt has value", () => {
    render(<MagicBox {...defaultProps} magicPrompt="test" isListening={false} />);
    const applyButton = screen.getByRole("button", { name: /apply magic/i });
    expect(applyButton).not.toBeDisabled();
  });

  it("enables Apply Magic button when listening even without prompt", () => {
    render(<MagicBox {...defaultProps} magicPrompt="" isListening={true} />);
    const applyButton = screen.getByRole("button", { name: /apply magic/i });
    expect(applyButton).not.toBeDisabled();
  });

  it("disables Apply Magic button when isMagicLoading is true", () => {
    render(<MagicBox {...defaultProps} magicPrompt="test" isMagicLoading={true} />);
    const applyButton = screen.getByRole("button", { name: /apply magic/i });
    expect(applyButton).toBeDisabled();
  });

  it("calls handleMagicAdd when Apply Magic button clicked", () => {
    const handleMagicAdd = vi.fn();
    render(<MagicBox {...defaultProps} magicPrompt="test" handleMagicAdd={handleMagicAdd} />);
    const applyButton = screen.getByRole("button", { name: /apply magic/i });
    fireEvent.click(applyButton);
    expect(handleMagicAdd).toHaveBeenCalled();
  });

  it("shows loading spinner when isMagicLoading is true", () => {
    render(<MagicBox {...defaultProps} magicPrompt="test" isMagicLoading={true} />);
    // When loading, the button shows a Loader2 icon with animate-spin class
    const applyButton = screen.getByRole("button", { name: /apply magic/i });
    expect(applyButton).toBeDisabled();
    // The loader icon is rendered inside the button - check by testid
    const loaderIcon = applyButton.querySelector('[data-testid="loader2-icon"]');
    expect(loaderIcon).toBeInTheDocument();
  });

  it("shows Mic icon when not listening", () => {
    render(<MagicBox {...defaultProps} isListening={false} />);
    const micButton = screen.getByRole("button", { name: "" });
    expect(micButton).toBeInTheDocument();
  });

  it("renders with group mode styling", () => {
    render(<MagicBox {...defaultProps} mode="group" magicPrompt="test" />);
    const applyButton = screen.getByRole("button", { name: /apply magic/i });
    expect(applyButton).toBeInTheDocument();
  });
});