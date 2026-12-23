// =============================================================================
// frontend/tests/unit/components/personal-expense/CommandBar.test.jsx
// Unit tests for the personal-expense CommandBar component
// =============================================================================

// @vitest-environment jsdom

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import React from "react";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";

vi.mock("lucide-react", () => ({
  Mic: () => React.createElement("svg", { "data-testid": "mic-icon" }),
  Loader2: () => React.createElement("svg", { "data-testid": "loader2-icon" }),
}));

vi.mock("react-icons/fa", () => ({
  FaArrowDown: () =>
    React.createElement("span", { "data-testid": "fa-arrow-down" }),
}));

import { CommandBar } from "../../../../src/components/personal-expense/CommandBar";

describe("CommandBar component (personal-expense)", () => {
  const makeProps = (overrides = {}) => ({
    isAtBottom: true,
    scrollToBottom: vi.fn(),
    amount: "",
    setAmount: vi.fn(),
    text: "",
    setText: vi.fn(),
    handleAddExpense: vi.fn(),
    loading: false,
    handleVoiceInput: vi.fn(),
    isListening: false,
    isProcessingVoice: false,
    ...overrides,
  });

  const descriptionInput = () =>
    screen.getByPlaceholderText("What did you spend on?");

  beforeEach(() => vi.clearAllMocks());
  afterEach(() => cleanup());

  it("does not render the scroll-to-bottom button when at the bottom", () => {
    render(<CommandBar {...makeProps()} />);
    expect(screen.queryByTestId("fa-arrow-down")).toBeNull();
  });

  it("renders the scroll-to-bottom button and scrolls when not at the bottom", () => {
    const scrollToBottom = vi.fn();
    render(<CommandBar {...makeProps({ isAtBottom: false, scrollToBottom })} />);
    fireEvent.click(screen.getByTestId("fa-arrow-down"));
    expect(scrollToBottom).toHaveBeenCalled();
  });

  it("sets a numeric amount when the input changes", () => {
    const setAmount = vi.fn();
    render(<CommandBar {...makeProps({ setAmount })} />);
    fireEvent.change(screen.getByPlaceholderText("0.00"), {
      target: { value: "12" },
    });
    expect(setAmount).toHaveBeenLastCalledWith(12);
  });

  it("clears the amount when the input is emptied", () => {
    const setAmount = vi.fn();
    render(<CommandBar {...makeProps({ setAmount, amount: "12" })} />);
    fireEvent.change(screen.getByPlaceholderText("0.00"), {
      target: { value: "" },
    });
    expect(setAmount).toHaveBeenLastCalledWith("");
  });

  it("normalises leading zeros away from the amount", () => {
    const setAmount = vi.fn();
    render(<CommandBar {...makeProps({ setAmount, amount: "12" })} />);
    fireEvent.change(screen.getByPlaceholderText("0.00"), {
      target: { value: "007" },
    });
    expect(setAmount).toHaveBeenLastCalledWith(7);
  });

  it("keeps a decimal amount as a number", () => {
    const setAmount = vi.fn();
    render(<CommandBar {...makeProps({ setAmount })} />);
    fireEvent.change(screen.getByPlaceholderText("0.00"), {
      target: { value: "0.5" },
    });
    expect(setAmount).toHaveBeenLastCalledWith(0.5);
  });

  it("parses a negative amount as a number", () => {
    const setAmount = vi.fn();
    render(<CommandBar {...makeProps({ setAmount })} />);
    fireEvent.change(screen.getByPlaceholderText("0.00"), {
      target: { value: "-5" },
    });
    expect(setAmount).toHaveBeenLastCalledWith(-5);
  });

  it("resets the amount to an empty string when the value normalises to NaN", () => {
    const setAmount = vi.fn();
    render(<CommandBar {...makeProps({ setAmount, amount: "12" })} />);
    // "00" is preserved by jsdom (leading zeros not stripped), the regex
    // strips it to "" → parseFloat("") returns NaN → setAmount("")
    fireEvent.change(screen.getByPlaceholderText("0.00"), {
      target: { value: "00" },
    });
    expect(setAmount).toHaveBeenLastCalledWith("");
  });

  it("updates the description text", () => {
    const setText = vi.fn();
    render(<CommandBar {...makeProps({ setText })} />);
    fireEvent.change(descriptionInput(), { target: { value: "coffee" } });
    expect(setText).toHaveBeenCalledWith("coffee");
  });

  it("adds the expense when Enter is pressed in the description", () => {
    const handleAddExpense = vi.fn();
    render(<CommandBar {...makeProps({ handleAddExpense })} />);
    fireEvent.keyDown(descriptionInput(), { key: "Enter" });
    expect(handleAddExpense).toHaveBeenCalled();
  });

  it("ignores non-Enter keys in the description input", () => {
    const handleAddExpense = vi.fn();
    render(<CommandBar {...makeProps({ handleAddExpense })} />);
    fireEvent.keyDown(descriptionInput(), { key: "a" });
    expect(handleAddExpense).not.toHaveBeenCalled();
  });

  it("adds the expense from the button when not loading", () => {
    const handleAddExpense = vi.fn();
    render(<CommandBar {...makeProps({ handleAddExpense })} />);
    fireEvent.click(screen.getByRole("button", { name: /add expense/i }));
    expect(handleAddExpense).toHaveBeenCalled();
  });

  it("disables the add button while loading", () => {
    render(
      <CommandBar {...makeProps({ loading: true, handleAddExpense: vi.fn() })} />
    );
    expect(screen.getByRole("button", { name: /add expense/i })).toBeDisabled();
  });

  it("starts voice input and shows the mic icon when idle", () => {
    const handleVoiceInput = vi.fn();
    render(<CommandBar {...makeProps({ handleVoiceInput })} />);
    expect(screen.getByTestId("mic-icon")).toBeInTheDocument();
    expect(screen.queryByTestId("loader2-icon")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /voice/i }));
    expect(handleVoiceInput).toHaveBeenCalled();
  });

  it("disables the voice button while listening or processing", () => {
    render(
      <CommandBar
        {...makeProps({
          isListening: true,
          isProcessingVoice: true,
          handleVoiceInput: vi.fn(),
        })}
      />
    );
    expect(screen.getByRole("button", { name: /voice/i })).toBeDisabled();
  });

  it("shows the loader instead of the mic while processing voice", () => {
    const props = makeProps({ isProcessingVoice: true, handleVoiceInput: vi.fn() });
    render(<CommandBar {...props} />);
    expect(screen.getByTestId("loader2-icon")).toBeInTheDocument();
    expect(screen.queryByTestId("mic-icon")).toBeNull();
  });
});
