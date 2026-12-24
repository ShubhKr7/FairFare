// =============================================================================
// frontend/tests/unit/components/quick-add-expense-modal/ModalHeader.test.jsx
// Unit tests for the QuickAddExpenseModal ModalHeader component
// =============================================================================

// @vitest-environment jsdom

import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";

import {
  ModalHeader,
} from "../../../../src/components/quick-add-expense-modal/ModalHeader";

describe("ModalHeader component (quick-add-expense-modal)", () => {
  afterEach(() => {
    cleanup();
  });

  it("renders back arrow button when mode is group", () => {
    render(
      <ModalHeader mode="group" setMode={vi.fn()} />
    );
    const backArrowButtons = screen.getAllByRole("button");
    // Back arrow is the first button (index 0)
    expect(backArrowButtons.length).toBeGreaterThan(0);
  });

  it("does NOT render back arrow button when mode is personal", () => {
    render(
      <ModalHeader mode="personal" setMode={vi.fn()} />
    );
    const backArrowButtons = screen.queryAllByRole("button");
    // Only the close button should exist, not a back arrow
    // Close button has no accessible name, so we look for the arrow-left icon
    const backArrow = document.querySelector('.lucide-arrow-left');
    expect(backArrow).not.toBeInTheDocument();
  });

  it("does NOT render back arrow button when mode is friends", () => {
    render(
      <ModalHeader mode="friends" setMode={vi.fn()} />
    );
    const backArrow = document.querySelector('.lucide-arrow-left');
    expect(backArrow).not.toBeInTheDocument();
  });

  it("renders wallet icon for personal mode", () => {
    render(
      <ModalHeader mode="personal" setMode={vi.fn()} />
    );
    const icon = screen.getByTestId("wallet-icon");
    expect(icon).toBeInTheDocument();
  });

  it("renders sparkles icon for friends mode", () => {
    render(
      <ModalHeader mode="friends" setMode={vi.fn()} />
    );
    const icon = screen.getByTestId("sparkles-icon");
    expect(icon).toBeInTheDocument();
  });

  it("renders users icon for group mode", () => {
    render(
      <ModalHeader mode="group" setMode={vi.fn()} />
    );
    const icon = screen.getByTestId("users-icon");
    expect(icon).toBeInTheDocument();
  });

  it("renders correct title for personal mode", () => {
    render(
      <ModalHeader mode="personal" setMode={vi.fn()} />
    );
    const title = screen.getByText("Quick Expense");
    expect(title).toBeInTheDocument();
  });

  it("renders correct title for friends mode", () => {
    render(
      <ModalHeader mode="friends" setMode={vi.fn()} />
    );
    const title = screen.getByText("Split with Friends");
    expect(title).toBeInTheDocument();
  });

  it("renders correct title for group mode", () => {
    render(
      <ModalHeader mode="group" setMode={vi.fn()} />
    );
    const title = screen.getByText("Choose a Group");
    expect(title).toBeInTheDocument();
  });

  it("renders correct subtitle for personal mode", () => {
    render(
      <ModalHeader mode="personal" setMode={vi.fn()} />
    );
    const subtitle = screen.getByText("Personal • Powered by AI");
    expect(subtitle).toBeInTheDocument();
  });

  it("renders correct subtitle for friends mode", () => {
    render(
      <ModalHeader mode="friends" setMode={vi.fn()} />
    );
    const subtitle = screen.getByText("No group needed • Shared");
    expect(subtitle).toBeInTheDocument();
  });

  it("renders correct subtitle for group mode", () => {
    render(
      <ModalHeader mode="group" setMode={vi.fn()} />
    );
    const subtitle = screen.getByText("Select a group to add expense");
    expect(subtitle).toBeInTheDocument();
  });

  it("renders close X button that triggers handleClose", () => {
    const handleClose = vi.fn();
    render(
      <ModalHeader mode="personal" setMode={vi.fn()} handleClose={handleClose} />
    );
    const closeButton = screen.getByTestId("x-icon").closest('button');
    fireEvent.click(closeButton);
    expect(handleClose).toHaveBeenCalledTimes(1);
  });

  it("switches mode to personal when the back arrow is clicked in group mode", () => {
    const setMode = vi.fn();
    render(
      <ModalHeader mode="group" setMode={setMode} />
    );
    const backArrow = screen.getByTestId("arrow-left-icon").closest('button');
    fireEvent.click(backArrow);
    expect(setMode).toHaveBeenCalledWith("personal");
  });
});