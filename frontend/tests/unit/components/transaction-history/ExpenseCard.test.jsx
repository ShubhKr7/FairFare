// =============================================================================
// frontend/tests/unit/components/transaction-history/ExpenseCard.test.jsx
// -----------------------------------------------------------------------------
// Unit/Integration tests for the ExpenseCard component
// =============================================================================

// @vitest-environment jsdom

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import React from "react";
import { render, screen, fireEvent, waitFor, cleanup } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { ExpenseCard } from "../../../../src/components/transaction-history/ExpenseCard";

describe("ExpenseCard component", () => {
  const baseProps = {
    tx: {
      _id: "tx_123",
      title: "Lunch",
      amount: 250,
      createdAt: "2024-01-15T12:00:00Z",
      paidBy: { _id: "user_123", upiId: "user@upi" },
      groupName: null,
      imageUrl: null,
    },
    isUser: true,
    owedEntry: { user: { _id: "friend_123" }, amount: 125 },
    txAmount: 125,
    isNonGroup: true,
    openTxMenu: vi.fn(),
    openMenuTxId: null,
    menuOpenUp: false,
    setOpenMenuTxId: vi.fn(),
    handleShareTransaction: vi.fn(),
    handleEditGroupExpense: vi.fn(),
    handleDeleteGroupExpense: vi.fn(),
    setViewTx: vi.fn(),
    storedUser: { _id: "user_123", upiId: "user@upi" },
    userId: "user_123",
    friendId: "friend_123",
    getBalanceDisplay: vi.fn(() => ({ label: "You owe", amount: "125" })),
    netBalance: -125,
    handleDeleteExpense: vi.fn(),
    deleteConfirm: null,
    setDeleteConfirm: vi.fn(),
    loading: false,
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  const renderExpenseCard = (props = {}) => {
    return render(
      React.createElement(ExpenseCard, { ...baseProps, ...props })
    );
  };

  it("renders expense title", () => {
    renderExpenseCard();

    expect(screen.getByText("Lunch")).toBeInTheDocument();
  });

  it("renders expense amount", () => {
    renderExpenseCard();

    expect(screen.getByText("₹125.00")).toBeInTheDocument();
  });

  it("renders date and time", () => {
    renderExpenseCard();

    expect(screen.getByText(new Date("2024-01-15T12:00:00Z").toLocaleDateString())).toBeInTheDocument();
    expect(screen.getByText(new Date("2024-01-15T12:00:00Z").toLocaleTimeString())).toBeInTheDocument();
  });

  it("shows 'You Paid' when isUser is true", () => {
    renderExpenseCard({ isUser: true });

    expect(screen.getByText("You Paid")).toBeInTheDocument();
  });

  it("shows 'They Paid' when isUser is false", () => {
    renderExpenseCard({ isUser: false });

    expect(screen.getByText("They Paid")).toBeInTheDocument();
  });

  it("renders group name when available", () => {
    renderExpenseCard({
      tx: { ...baseProps.tx, groupName: "Trip to Goa" },
      isNonGroup: false,
    });

    expect(screen.getByText("Trip to Goa")).toBeInTheDocument();
  });

  it("renders options button for user's non-group transaction", () => {
    renderExpenseCard({ isUser: true, isNonGroup: true });

    const menuButton = screen.getByLabelText("Expense Actions");
    expect(menuButton).toBeInTheDocument();
  });

  it("renders options button for user's group transaction", () => {
    renderExpenseCard({ isUser: true, isNonGroup: false });

    const menuButton = screen.getByLabelText("Group Expense Actions");
    expect(menuButton).toBeInTheDocument();
  });

  it("renders options button for friend's non-group transaction", () => {
    renderExpenseCard({ isUser: false, isNonGroup: true });

    const menuButton = screen.getByLabelText("Expense Actions");
    expect(menuButton).toBeInTheDocument();
  });

  it("renders options button for friend's group transaction", () => {
    renderExpenseCard({ isUser: false, isNonGroup: false });

    const menuButton = screen.getByLabelText("Group Expense Actions");
    expect(menuButton).toBeInTheDocument();
  });

  it("opens menu when options button is clicked (user non-group)", () => {
    renderExpenseCard({ isUser: true, isNonGroup: true });

    const menuButton = screen.getByLabelText("Expense Actions");
    fireEvent.click(menuButton);

    expect(baseProps.openTxMenu).toHaveBeenCalled();
  });

  it("opens menu when options button is clicked (friend non-group)", () => {
    renderExpenseCard({ isUser: false, isNonGroup: true });

    const menuButton = screen.getByLabelText("Expense Actions");
    fireEvent.click(menuButton);

    expect(baseProps.openTxMenu).toHaveBeenCalled();
  });

  it("shows menu dropdown when openMenuTxId matches tx._id", () => {
    renderExpenseCard({
      openMenuTxId: "tx_123",
      isUser: true,
      isNonGroup: true,
    });

    const menuButton = screen.getByLabelText("Expense Actions");
    fireEvent.click(menuButton);

    // Menu should be open
    expect(screen.getByText("Share Receipt")).toBeInTheDocument();
    expect(screen.getByText("Delete")).toBeInTheDocument();
  });

  it("shows 'Show Image' option when tx has imageUrl", () => {
    renderExpenseCard({
      tx: { ...baseProps.tx, imageUrl: "https://example.com/image.jpg" },
      openMenuTxId: "tx_123",
      isUser: true,
      isNonGroup: true,
    });

    const menuButton = screen.getByLabelText("Expense Actions");
    fireEvent.click(menuButton);

    expect(screen.getByText("Show Image")).toBeInTheDocument();
  });

  it("calls setViewTx when 'Show Image' is clicked", () => {
    const txWithImage = { ...baseProps.tx, imageUrl: "https://example.com/image.jpg" };
    renderExpenseCard({
      tx: txWithImage,
      openMenuTxId: "tx_123",
      isUser: true,
      isNonGroup: true,
    });

    const menuButton = screen.getByLabelText("Expense Actions");
    fireEvent.click(menuButton);

    fireEvent.click(screen.getByText("Show Image"));

    expect(baseProps.setViewTx).toHaveBeenCalledWith(txWithImage);
    expect(baseProps.setOpenMenuTxId).toHaveBeenCalledWith(null);
  });

  it("calls handleShareTransaction when 'Share Receipt' is clicked", () => {
    renderExpenseCard({
      openMenuTxId: "tx_123",
      isUser: true,
      isNonGroup: true,
    });

    const menuButton = screen.getByLabelText("Expense Actions");
    fireEvent.click(menuButton);

    fireEvent.click(screen.getByText("Share Receipt"));

    expect(baseProps.handleShareTransaction).toHaveBeenCalledWith(
      "tx_123",
      125,
      "user@upi"
    );
    expect(baseProps.setOpenMenuTxId).toHaveBeenCalledWith(null);
  });

  it("calls setDeleteConfirm when 'Delete' is clicked (non-group)", () => {
    renderExpenseCard({
      openMenuTxId: "tx_123",
      isUser: true,
      isNonGroup: true,
    });

    const menuButton = screen.getByLabelText("Expense Actions");
    fireEvent.click(menuButton);

    fireEvent.click(screen.getByText("Delete"));

    expect(baseProps.setDeleteConfirm).toHaveBeenCalledWith(baseProps.tx);
    expect(baseProps.setOpenMenuTxId).toHaveBeenCalledWith(null);
  });

  it("calls handleEditGroupExpense when 'Edit Expense' is clicked (group)", () => {
    renderExpenseCard({
      openMenuTxId: "tx_123",
      isUser: true,
      isNonGroup: false,
    });

    const menuButton = screen.getByLabelText("Group Expense Actions");
    fireEvent.click(menuButton);

    fireEvent.click(screen.getByText("Edit Expense"));

    expect(baseProps.handleEditGroupExpense).toHaveBeenCalledWith(baseProps.tx);
    expect(baseProps.setOpenMenuTxId).toHaveBeenCalledWith(null);
  });

  it("calls handleDeleteGroupExpense when 'Delete in Group' is clicked", () => {
    renderExpenseCard({
      openMenuTxId: "tx_123",
      isUser: true,
      isNonGroup: false,
    });

    const menuButton = screen.getByLabelText("Group Expense Actions");
    fireEvent.click(menuButton);

    fireEvent.click(screen.getByText("Delete in Group"));

    expect(baseProps.handleDeleteGroupExpense).toHaveBeenCalledWith(baseProps.tx);
    expect(baseProps.setOpenMenuTxId).toHaveBeenCalledWith(null);
  });

  it("renders card with correct styling for user (right-aligned)", () => {
    renderExpenseCard({ isUser: true });

    const card = screen.getByText("Lunch").closest("div[id^='tx-card-']");
    expect(card).toHaveClass("bg-indigo-950/30");
    expect(card).toHaveClass("border-indigo-500/30");
    // Check outer wrapper has justify-end
    const wrapper = card.closest("div[class*='flex']");
    expect(wrapper).toHaveClass("justify-end");
  });

  it("renders card with correct styling for friend (left-aligned)", () => {
    renderExpenseCard({ isUser: false });

    const card = screen.getByText("Lunch").closest("div[id^='tx-card-']");
    expect(card).toHaveClass("bg-zinc-900/60");
    expect(card).toHaveClass("border-white/10");
    // Check outer wrapper has justify-start
    const wrapper = card.closest("div[class*='flex']");
    expect(wrapper).toHaveClass("justify-start");
  });

  it("renders transaction ID on card element", () => {
    renderExpenseCard();

    // Find the element with the correct id attribute
    const cardWithId = document.querySelector('[id="tx-card-tx_123"]');
    expect(cardWithId).toBeInTheDocument();
    expect(cardWithId).toContainElement(screen.getByText("Lunch"));
  });

  it("formats amount with 2 decimal places", () => {
    renderExpenseCard({ txAmount: 125.5 });

    expect(screen.getByText("₹125.50")).toBeInTheDocument();
  });

  it("shows 'Untitled Transaction' when title is missing", () => {
    renderExpenseCard({
      tx: { ...baseProps.tx, title: null },
    });

    expect(screen.getByText("Untitled Transaction")).toBeInTheDocument();
  });

  it("shows 'Untitled Transaction' when title is empty string", () => {
    renderExpenseCard({
      tx: { ...baseProps.tx, title: "" },
    });

    expect(screen.getByText("Untitled Transaction")).toBeInTheDocument();
  });

  it("positions menu above or below based on menuOpenUp", () => {
    const { rerender } = renderExpenseCard({
      openMenuTxId: "tx_123",
      menuOpenUp: false,
      isUser: true,
      isNonGroup: true,
    });

    const menuButton = screen.getByLabelText("Expense Actions");
    fireEvent.click(menuButton);

    const menu = screen.getByText("Share Receipt").closest("div[class*='absolute']");
    expect(menu).toHaveClass("top-full");

    rerender(
      React.createElement(ExpenseCard, { ...baseProps, openMenuTxId: "tx_123", menuOpenUp: true, isUser: true, isNonGroup: true })
    );

    fireEvent.click(screen.getByLabelText("Expense Actions"));
    const menuUp = screen.getByText("Share Receipt").closest("div[class*='absolute']");
    expect(menuUp).toHaveClass("bottom-full");
  });
});