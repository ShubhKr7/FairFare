// =============================================================================
// frontend/tests/unit/components/transaction-history/CommandBar.test.jsx
// Unit tests for the CommandBar component
// =============================================================================

// @vitest-environment jsdom

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import React from "react";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";

// FaArrowDown is not covered by the global react-icons/fa mock in tests/setup.js,
// so provide a local mock for this file only.
vi.mock("react-icons/fa", () => ({
  FaArrowDown: (props) =>
    React.createElement("svg", { "data-testid": "fa-arrow-down", ...props }),
}));

import { CommandBar } from "../../../../src/components/transaction-history/CommandBar";

describe("CommandBar component", () => {
  const setAmount = vi.fn();
  const setText = vi.fn();
  const confirmReceived = vi.fn();
  const confirmPaid = vi.fn();
  const scrollToBottom = vi.fn();

  const baseProps = {
    amount: 0,
    setAmount,
    text: "",
    setText,
    loading: false,
    confirmReceived,
    confirmPaid,
    isAtBottom: true,
    scrollToBottom,
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  const renderBar = (overrides = {}) => render(<CommandBar {...baseProps} {...overrides} />);

  describe("scroll-to-bottom button", () => {
    it("is hidden when isAtBottom is true", () => {
      renderBar({ isAtBottom: true });
      expect(screen.queryByTestId("fa-arrow-down")).toBeNull();
    });

    it("is shown when isAtBottom is false and calls scrollToBottom on click", () => {
      renderBar({ isAtBottom: false });
      const btn = screen.getByTestId("fa-arrow-down").closest("button");
      fireEvent.click(btn);
      expect(scrollToBottom).toHaveBeenCalledTimes(1);
    });
  });

  describe("amount input", () => {
    it("clears the amount when the input is emptied", () => {
      renderBar({ amount: 10 });
      fireEvent.change(screen.getByPlaceholderText("0.00"), { target: { value: "" } });
      expect(setAmount).toHaveBeenCalledWith("");
    });

    it("strips leading zeros from positive numbers", () => {
      renderBar({ amount: 0 });
      fireEvent.change(screen.getByPlaceholderText("0.00"), { target: { value: "007.50" } });
      expect(setAmount).toHaveBeenCalledWith(7.5);
    });

    it("clears a trailing-dot '0.' input (jsdom empties the value)", () => {
      renderBar({ amount: 0 });
      fireEvent.change(screen.getByPlaceholderText("0.00"), { target: { value: "0." } });
      // jsdom sanitizes "0." to "", so the empty-value branch runs
      expect(setAmount).toHaveBeenCalledWith("");
    });

    it("strips extra leading zeros from negative numbers", () => {
      renderBar({ amount: 0 });
      fireEvent.change(screen.getByPlaceholderText("0.00"), { target: { value: "-005.25" } });
      expect(setAmount).toHaveBeenCalledWith(-5.25);
    });

    it("keeps '-0.' input as-is (clears to empty)", () => {
      renderBar({ amount: 0 });
      fireEvent.change(screen.getByPlaceholderText("0.00"), { target: { value: "-0." } });
      // "-0." matches the guard, which clears to ""
      expect(setAmount).toHaveBeenCalledWith("");
    });

    it("parses a normal positive value", () => {
      renderBar({ amount: 0 });
      fireEvent.change(screen.getByPlaceholderText("0.00"), { target: { value: "42.10" } });
      expect(setAmount).toHaveBeenCalledWith(42.1);
    });

    it("clears a plain negative without a leading zero (mangles to '--42' -> NaN)", () => {
      renderBar({ amount: 0 });
      fireEvent.change(screen.getByPlaceholderText("0.00"), { target: { value: "-42" } });
      // The negative branch prepends "-" to an already-negative string:
      // "-42".replace(/^-0+/, "") === "-42" => "-" + "-42" === "--42" => NaN => ""
      expect(setAmount).toHaveBeenCalledWith("");
    });
  });

  describe("note input", () => {
    it("calls setText with the entered text", () => {
      renderBar({ text: "lunch" });
      fireEvent.change(screen.getByPlaceholderText("Add a note..."), { target: { value: "dinner" } });
      expect(setText).toHaveBeenCalledWith("dinner");
    });
  });

  describe("action buttons", () => {
    it("calls confirmReceived and confirmPaid when enabled", () => {
      renderBar({ loading: false });
      fireEvent.click(screen.getByText("+ Received"));
      expect(confirmReceived).toHaveBeenCalledTimes(1);
      fireEvent.click(screen.getByText("- Paid"));
      expect(confirmPaid).toHaveBeenCalledTimes(1);
    });

    it("disables both buttons when loading is true", () => {
      renderBar({ loading: true });
      expect(screen.getByText("+ Received")).toBeDisabled();
      expect(screen.getByText("- Paid")).toBeDisabled();
    });
  });
});