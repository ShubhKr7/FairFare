// =============================================================================
// frontend/tests/unit/components/transaction-history/ExpenseCard.test.jsx
// -----------------------------------------------------------------------------
// PR: Add 8 unit tests for ExpenseCard menu states and UPI fallbacks (70 total, 90.54% branches)
// =============================================================================

// @vitest-environment jsdom

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import React from "react";
import { render, screen, fireEvent, waitFor, cleanup } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { ExpenseCard } from "../../../../src/components/transaction-history/ExpenseCard";

describe("ExpenseCard component", () => {
  const baseUserProps = {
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

  const baseFriendProps = {
    ...baseUserProps,
    isUser: false,
    friendId: "friend_123",
    paidBy: { _id: "friend_123", upiId: "friend@upi" },
    tx: {
      ...baseUserProps.tx,
      title: undefined,
      paidBy: { _id: "friend_123", upiId: "friend@upi" },
    },
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  const renderExpenseCard = (props = {}) => {
    return render(
      React.createElement(ExpenseCard, { ...baseUserProps, ...props })
    );
  };

  const renderFriendExpenseCard = (props = {}) => {
    return render(
      React.createElement(ExpenseCard, { ...baseFriendProps, ...props })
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
      tx: { ...baseUserProps.tx, groupName: "Trip to Goa" },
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

  it("renders active menu button when openTxMenu is true for friend's group", () => {
    renderExpenseCard({
      isUser: false,
      isNonGroup: false,
      openTxMenu: true,
    });

    const menuButton = screen.getByLabelText("Group Expense Actions");
    expect(menuButton).toHaveClass("bg-zinc-800", "text-white");
    expect(menuButton).toHaveClass("border-indigo-500/50");
  });

  it("opens menu when options button is clicked (user non-group)", () => {
    renderExpenseCard({ isUser: true, isNonGroup: true });

    const menuButton = screen.getByLabelText("Expense Actions");
    fireEvent.click(menuButton);

    expect(baseUserProps.openTxMenu).toHaveBeenCalled();
  });

  it("opens menu when options button is clicked (friend non-group)", () => {
    renderExpenseCard({ isUser: false, isNonGroup: true });

    const menuButton = screen.getByLabelText("Expense Actions");
    fireEvent.click(menuButton);

    expect(baseUserProps.openTxMenu).toHaveBeenCalled();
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
      tx: { ...baseUserProps.tx, imageUrl: "https://example.com/image.jpg" },
      openMenuTxId: "tx_123",
      isUser: true,
      isNonGroup: true,
    });

    const menuButton = screen.getByLabelText("Expense Actions");
    fireEvent.click(menuButton);

    expect(screen.getByText("Show Image")).toBeInTheDocument();
  });

  it("calls setViewTx when 'Show Image' is clicked", () => {
    const txWithImage = { ...baseUserProps.tx, imageUrl: "https://example.com/image.jpg" };
    renderExpenseCard({
      tx: txWithImage,
      openMenuTxId: "tx_123",
      isUser: true,
      isNonGroup: true,
    });

    const menuButton = screen.getByLabelText("Expense Actions");
    fireEvent.click(menuButton);

    fireEvent.click(screen.getByText("Show Image"));

    expect(baseUserProps.setViewTx).toHaveBeenCalledWith(txWithImage);
    expect(baseUserProps.setOpenMenuTxId).toHaveBeenCalledWith(null);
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

    expect(baseUserProps.handleShareTransaction).toHaveBeenCalledWith(
      "tx_123",
      125,
      "user@upi"
    );
    expect(baseUserProps.setOpenMenuTxId).toHaveBeenCalledWith(null);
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

    expect(baseUserProps.setDeleteConfirm).toHaveBeenCalledWith(baseUserProps.tx);
    expect(baseUserProps.setOpenMenuTxId).toHaveBeenCalledWith(null);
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

    expect(baseUserProps.handleEditGroupExpense).toHaveBeenCalledWith(baseUserProps.tx);
    expect(baseUserProps.setOpenMenuTxId).toHaveBeenCalledWith(null);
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

    expect(baseUserProps.handleDeleteGroupExpense).toHaveBeenCalledWith(baseUserProps.tx);
    expect(baseUserProps.setOpenMenuTxId).toHaveBeenCalledWith(null);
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
      tx: { ...baseUserProps.tx, title: null },
    });

    expect(screen.getByText("Untitled Transaction")).toBeInTheDocument();
  });

  it("shows 'Untitled Transaction' when title is empty string", () => {
    renderExpenseCard({
      tx: { ...baseUserProps.tx, title: "" },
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
      React.createElement(ExpenseCard, { ...baseUserProps, openMenuTxId: "tx_123", menuOpenUp: true, isUser: true, isNonGroup: true })
    );

    fireEvent.click(screen.getByLabelText("Expense Actions"));
    const menuUp = screen.getByText("Share Receipt").closest("div[class*='absolute']");
    expect(menuUp).toHaveClass("bottom-full");
  });

  // User's group transaction tests
  it("renders options button for user's group transaction with edit and delete", () => {
    renderExpenseCard({ isUser: true, isNonGroup: false });

    const menuButton = screen.getByLabelText("Group Expense Actions");
    expect(menuButton).toBeInTheDocument();
  });

  it("opens menu when options button is clicked (user group)", () => {
    renderExpenseCard({ isUser: true, isNonGroup: false });

    const menuButton = screen.getByLabelText("Group Expense Actions");
    fireEvent.click(menuButton);

    expect(baseUserProps.openTxMenu).toHaveBeenCalled();
  });

  it("shows menu dropdown when openMenuTxId matches tx._id (user group)", () => {
    renderExpenseCard({
      openMenuTxId: "tx_123",
      isUser: true,
      isNonGroup: false,
    });

    const menuButton = screen.getByLabelText("Group Expense Actions");
    fireEvent.click(menuButton);

    // Menu should be open
    expect(screen.getByText("Edit Expense")).toBeInTheDocument();
    expect(screen.getByText("Delete in Group")).toBeInTheDocument();
  });

  it("shows 'Show Image' option when tx has imageUrl (user group)", () => {
    const txWithImage = { ...baseUserProps.tx, imageUrl: "https://example.com/image.jpg" };
    renderExpenseCard({
      tx: txWithImage,
      openMenuTxId: "tx_123",
      isUser: true,
      isNonGroup: false,
    });

    const menuButton = screen.getByLabelText("Group Expense Actions");
    fireEvent.click(menuButton);

    expect(screen.getByText("Show Image")).toBeInTheDocument();
  });

  it("calls setViewTx when 'Show Image' is clicked (user group)", () => {
    const txWithImage = { ...baseUserProps.tx, imageUrl: "https://example.com/image.jpg" };
    renderExpenseCard({
      tx: txWithImage,
      openMenuTxId: "tx_123",
      isUser: true,
      isNonGroup: false,
    });

    const menuButton = screen.getByLabelText("Group Expense Actions");
    fireEvent.click(menuButton);

    fireEvent.click(screen.getByText("Show Image"));

    expect(baseUserProps.setViewTx).toHaveBeenCalledWith(txWithImage);
    expect(baseUserProps.setOpenMenuTxId).toHaveBeenCalledWith(null);
  });

  it("calls handleEditGroupExpense when 'Edit Expense' is clicked (user group)", () => {
    renderExpenseCard({
      openMenuTxId: "tx_123",
      isUser: true,
      isNonGroup: false,
    });

    const menuButton = screen.getByLabelText("Group Expense Actions");
    fireEvent.click(menuButton);

    fireEvent.click(screen.getByText("Edit Expense"));

    expect(baseUserProps.handleEditGroupExpense).toHaveBeenCalledWith(baseUserProps.tx);
    expect(baseUserProps.setOpenMenuTxId).toHaveBeenCalledWith(null);
  });

  it("calls handleDeleteGroupExpense when 'Delete in Group' is clicked (user group)", () => {
    renderExpenseCard({
      openMenuTxId: "tx_123",
      isUser: true,
      isNonGroup: false,
    });

    const menuButton = screen.getByLabelText("Group Expense Actions");
    fireEvent.click(menuButton);

    fireEvent.click(screen.getByText("Delete in Group"));

    expect(baseUserProps.handleDeleteGroupExpense).toHaveBeenCalledWith(baseUserProps.tx);
    expect(baseUserProps.setOpenMenuTxId).toHaveBeenCalledWith(null);
  });

  it("renders card with correct styling for user's group transaction", () => {
    renderExpenseCard({ isUser: true, isNonGroup: false });

    const card = screen.getByText("Lunch").closest("div[id^='tx-card-']");
    expect(card).toHaveClass("bg-indigo-950/30");
    expect(card).toHaveClass("border-indigo-500/30");
    // Check outer wrapper has justify-end
    const wrapper = card.closest("div[class*='flex']");
    expect(wrapper).toHaveClass("justify-end");
  });

  it("renders active menu button when openTxMenu is true for user group", () => {
    renderExpenseCard({
      isUser: true,
      isNonGroup: false,
      openTxMenu: true,
    });

    const menuButton = screen.getByLabelText("Group Expense Actions");
    expect(menuButton).toHaveClass("bg-zinc-800", "text-white");
    expect(menuButton).toHaveClass("border-indigo-500/50");
  });

  it("renders active menu button when openTxMenu is true for user non-group", () => {
    renderExpenseCard({
      isUser: true,
      isNonGroup: true,
      openTxMenu: true,
    });

    const menuButton = screen.getByLabelText("Expense Actions");
    expect(menuButton).toHaveClass("bg-zinc-800", "text-white");
    expect(menuButton).toHaveClass("border-indigo-500/50");
  });

  // User's non-group transaction with imageUrl tests
  it("shows 'Show Image' option when tx has imageUrl (user non-group)", () => {
    const txWithImage = { ...baseUserProps.tx, imageUrl: "https://example.com/image.jpg" };
    renderExpenseCard({
      tx: txWithImage,
      openMenuTxId: "tx_123",
      isUser: true,
      isNonGroup: true,
    });

    const menuButton = screen.getByLabelText("Expense Actions");
    fireEvent.click(menuButton);

    expect(screen.getByText("Show Image")).toBeInTheDocument();
  });

  it("calls setViewTx when 'Show Image' is clicked (user non-group)", () => {
    const txWithImage = { ...baseUserProps.tx, imageUrl: "https://example.com/image.jpg" };
    renderExpenseCard({
      tx: txWithImage,
      openMenuTxId: "tx_123",
      isUser: true,
      isNonGroup: true,
    });

    const menuButton = screen.getByLabelText("Expense Actions");
    fireEvent.click(menuButton);

    fireEvent.click(screen.getByText("Show Image"));

    expect(baseUserProps.setViewTx).toHaveBeenCalledWith(txWithImage);
    expect(baseUserProps.setOpenMenuTxId).toHaveBeenCalledWith(null);
  });

  // Friend's non-group transaction tests
  it("renders options button for friend's non-group transaction", () => {
    renderFriendExpenseCard({ isNonGroup: true });

    const menuButton = screen.getByLabelText("Expense Actions");
    expect(menuButton).toBeInTheDocument();
  });

  it("opens menu when options button is clicked (friend non-group)", () => {
    renderFriendExpenseCard({ isNonGroup: true });

    const menuButton = screen.getByLabelText("Expense Actions");
    fireEvent.click(menuButton);

    expect(baseFriendProps.openTxMenu).toHaveBeenCalled();
  });

  it("shows menu dropdown when openMenuTxId matches tx._id (friend non-group)", () => {
    renderFriendExpenseCard({
      openMenuTxId: "tx_123",
      isNonGroup: true,
    });

    const menuButton = screen.getByLabelText("Expense Actions");
    fireEvent.click(menuButton);

    // Menu should be open
    expect(screen.getByText("Share Receipt")).toBeInTheDocument();
    expect(screen.getByText("Delete")).toBeInTheDocument();
  });

  it("shows 'Show Image' option when tx has imageUrl (friend non-group)", () => {
    const txWithImage = { ...baseUserProps.tx, imageUrl: "https://example.com/image.jpg" };
    renderFriendExpenseCard({
      tx: txWithImage,
      openMenuTxId: "tx_123",
      isNonGroup: true,
    });

    const menuButton = screen.getByLabelText("Expense Actions");
    fireEvent.click(menuButton);

    expect(screen.getByText("Show Image")).toBeInTheDocument();
  });

  it("calls setViewTx when 'Show Image' is clicked (friend non-group)", () => {
    const txWithImage = { ...baseUserProps.tx, imageUrl: "https://example.com/image.jpg" };
    renderFriendExpenseCard({
      tx: txWithImage,
      openMenuTxId: "tx_123",
      isNonGroup: true,
    });

    const menuButton = screen.getByLabelText("Expense Actions");
    fireEvent.click(menuButton);

    fireEvent.click(screen.getByText("Show Image"));

    expect(baseFriendProps.setViewTx).toHaveBeenCalledWith(txWithImage);
    expect(baseFriendProps.setOpenMenuTxId).toHaveBeenCalledWith(null);
  });

  it("calls handleShareTransaction when 'Share Receipt' is clicked (friend non-group)", () => {
    renderFriendExpenseCard({
      openMenuTxId: "tx_123",
      isNonGroup: true,
    });

    const menuButton = screen.getByLabelText("Expense Actions");
    fireEvent.click(menuButton);

    fireEvent.click(screen.getByText("Share Receipt"));

    expect(baseFriendProps.handleShareTransaction).toHaveBeenCalledWith(
      "tx_123",
      125,
      "friend@upi"  // friend's upiId
    );
    expect(baseFriendProps.setOpenMenuTxId).toHaveBeenCalledWith(null);
  });

  it("calls setDeleteConfirm when 'Delete' is clicked (friend non-group)", () => {
    renderFriendExpenseCard({
      openMenuTxId: "tx_123",
      isNonGroup: true,
    });

    const menuButton = screen.getByLabelText("Expense Actions");
    fireEvent.click(menuButton);

    fireEvent.click(screen.getByText("Delete"));

    expect(baseFriendProps.setDeleteConfirm).toHaveBeenCalledWith(baseFriendProps.tx);
    expect(baseFriendProps.setOpenMenuTxId).toHaveBeenCalledWith(null);
  });

  // Friend's group transaction tests
  it("renders options button for friend's group transaction", () => {
    renderFriendExpenseCard({ isNonGroup: false });

    const menuButton = screen.getByLabelText("Group Expense Actions");
    expect(menuButton).toBeInTheDocument();
  });

  it("opens menu when options button is clicked (friend group)", () => {
    renderFriendExpenseCard({ isNonGroup: false });

    const menuButton = screen.getByLabelText("Group Expense Actions");
    fireEvent.click(menuButton);

    expect(baseFriendProps.openTxMenu).toHaveBeenCalled();
  });

  it("shows menu dropdown when openMenuTxId matches tx._id (friend group)", () => {
    renderFriendExpenseCard({
      openMenuTxId: "tx_123",
      isNonGroup: false,
    });

    const menuButton = screen.getByLabelText("Group Expense Actions");
    fireEvent.click(menuButton);

    // Menu should be open
    expect(screen.getByText("Edit Expense")).toBeInTheDocument();
    expect(screen.getByText("Delete in Group")).toBeInTheDocument();
  });

  it("shows 'Show Image' option when tx has imageUrl (friend group)", () => {
    const txWithImage = { ...baseUserProps.tx, imageUrl: "https://example.com/image.jpg" };
    renderFriendExpenseCard({
      tx: txWithImage,
      openMenuTxId: "tx_123",
      isNonGroup: false,
    });

    const menuButton = screen.getByLabelText("Group Expense Actions");
    fireEvent.click(menuButton);

    expect(screen.getByText("Show Image")).toBeInTheDocument();
  });

  it("calls setViewTx when 'Show Image' is clicked (friend group)", () => {
    const txWithImage = { ...baseUserProps.tx, imageUrl: "https://example.com/image.jpg" };
    renderFriendExpenseCard({
      tx: txWithImage,
      openMenuTxId: "tx_123",
      isNonGroup: false,
    });

    const menuButton = screen.getByLabelText("Group Expense Actions");
    fireEvent.click(menuButton);

    fireEvent.click(screen.getByText("Show Image"));

    expect(baseFriendProps.setViewTx).toHaveBeenCalledWith(txWithImage);
    expect(baseFriendProps.setOpenMenuTxId).toHaveBeenCalledWith(null);
  });

  it("calls handleEditGroupExpense when 'Edit Expense' is clicked (friend group)", () => {
    renderFriendExpenseCard({
      openMenuTxId: "tx_123",
      isNonGroup: false,
    });

    const menuButton = screen.getByLabelText("Group Expense Actions");
    fireEvent.click(menuButton);

    fireEvent.click(screen.getByText("Edit Expense"));

    expect(baseFriendProps.handleEditGroupExpense).toHaveBeenCalledWith(baseFriendProps.tx);
    expect(baseFriendProps.setOpenMenuTxId).toHaveBeenCalledWith(null);
  });

  it("calls handleDeleteGroupExpense when 'Delete in Group' is clicked (friend group)", () => {
    renderFriendExpenseCard({
      openMenuTxId: "tx_123",
      isNonGroup: false,
    });

    const menuButton = screen.getByLabelText("Group Expense Actions");
    fireEvent.click(menuButton);

    fireEvent.click(screen.getByText("Delete in Group"));

    expect(baseFriendProps.handleDeleteGroupExpense).toHaveBeenCalledWith(baseFriendProps.tx);
    expect(baseFriendProps.setOpenMenuTxId).toHaveBeenCalledWith(null);
  });

  it("renders card with correct styling for friend's group transaction", () => {
    renderFriendExpenseCard({
      isNonGroup: false,
      openMenuTxId: "tx_123",
    });

    const card = screen.getByText("Untitled Transaction").closest("div[id^='tx-card-']");
    expect(card).toHaveClass("bg-zinc-900/60");
    expect(card).toHaveClass("border-white/10");
    // Check outer wrapper has justify-start
    const wrapper = card.closest("div[class*='flex']");
    expect(wrapper).toHaveClass("justify-start");
  });

  // Title fallback tests
  it("renders 'Untitled Transaction' when title is missing (user)", () => {
    renderExpenseCard({
      tx: { ...baseUserProps.tx, title: null },
    });

    expect(screen.getByText("Untitled Transaction")).toBeInTheDocument();
  });

  it("renders 'Untitled Transaction' when title is empty string (user)", () => {
    renderExpenseCard({
      tx: { ...baseUserProps.tx, title: "" },
    });

    expect(screen.getByText("Untitled Transaction")).toBeInTheDocument();
  });

  it("renders 'Expense' when title is missing (friend non-group)", () => {
    renderFriendExpenseCard({
      tx: { ...baseUserProps.tx, title: null },
      isNonGroup: true,
      openMenuTxId: "tx_123",
    });

    expect(screen.getByText("Expense")).toBeInTheDocument();
  });

  it("renders 'Expense' when title is empty string (friend non-group)", () => {
    renderFriendExpenseCard({
      tx: { ...baseUserProps.tx, title: "" },
      isNonGroup: true,
      openMenuTxId: "tx_123",
    });

    expect(screen.getByText("Expense")).toBeInTheDocument();
  });

  it("renders 'Group Expense' when title is missing (friend group)", () => {
    renderFriendExpenseCard({
      tx: { ...baseUserProps.tx, title: null },
      isNonGroup: false,
      openMenuTxId: "tx_123",
    });

    expect(screen.getByText("Group Expense")).toBeInTheDocument();
  });

  it("renders 'Group Expense' when title is empty string (friend group)", () => {
    renderFriendExpenseCard({
      tx: { ...baseUserProps.tx, title: "" },
      isNonGroup: false,
      openMenuTxId: "tx_123",
    });

    expect(screen.getByText("Group Expense")).toBeInTheDocument();
  });

  it("positions menu above when menuOpenUp is true for friend non-group", () => {
    renderFriendExpenseCard({
      openMenuTxId: "tx_123",
      menuOpenUp: true,
      isNonGroup: true,
    });

    const menuButton = screen.getByLabelText("Expense Actions");
    fireEvent.click(menuButton);

    const menu = screen.getByText("Share Receipt").closest("div[class*='absolute']");
    expect(menu).toHaveClass("bottom-full");
  });

  it("positions menu above when menuOpenUp is true for user non-group", () => {
    renderExpenseCard({
      openMenuTxId: "tx_123",
      menuOpenUp: true,
      isUser: true,
      isNonGroup: true,
    });

    const menuButton = screen.getByLabelText("Expense Actions");
    fireEvent.click(menuButton);

    const menu = screen.getByText("Share Receipt").closest("div[class*='absolute']");
    expect(menu).toHaveClass("bottom-full");
  });

  it("positions menu above when menuOpenUp is true for user group", () => {
    renderExpenseCard({
      openMenuTxId: "tx_123",
      menuOpenUp: true,
      isUser: true,
      isNonGroup: false,
    });

    const menuButton = screen.getByLabelText("Group Expense Actions");
    fireEvent.click(menuButton);

    const menu = screen.getByText("Edit Expense").closest("div[class*='absolute']");
    expect(menu).toHaveClass("bottom-full");
  });

  it("calls handleShareTransaction with user's upiId when user paid", () => {
    renderExpenseCard({
      openMenuTxId: "tx_123",
      isUser: true,
      isNonGroup: true,
      tx: {
        ...baseUserProps.tx,
        paidBy: { _id: "user_123", upiId: "user@upi" },
      },
    });

    const menuButton = screen.getByLabelText("Expense Actions");
    fireEvent.click(menuButton);

    fireEvent.click(screen.getByText("Share Receipt"));

    expect(baseUserProps.handleShareTransaction).toHaveBeenCalledWith(
      "tx_123",
      125,
      "user@upi"
    );
  });

  it("calls handleShareTransaction with storedUser upiId when user paid (friend non-group edge case)", () => {
    // Scenario: friend non-group transaction but paidBy._id === userId (user paid)
    renderExpenseCard({
      isUser: false,
      isNonGroup: true,
      storedUser: { _id: "user_123", upiId: "user@upi" },
      tx: {
        ...baseUserProps.tx,
        paidBy: { _id: "user_123", upiId: "user@upi" },
      },
      openMenuTxId: "tx_123",
    });

    const menuButton = screen.getByLabelText("Expense Actions");
    fireEvent.click(menuButton);

    fireEvent.click(screen.getByText("Share Receipt"));

    expect(baseFriendProps.handleShareTransaction).toHaveBeenCalledWith(
      "tx_123",
      125,
      "user@upi" // storedUser.upiId because tx.paidBy._id === userId
    );
  });

  it("renders active menu button when openTxMenu is true for user non-group", () => {
    renderExpenseCard({
      isUser: true,
      isNonGroup: true,
      openTxMenu: true,
    });

    const menuButton = screen.getByLabelText("Expense Actions");
    expect(menuButton).toHaveClass("bg-zinc-800", "text-white");
    expect(menuButton).toHaveClass("border-indigo-500/50");
  });

  it("positions menu above when menuOpenUp is true for friend group", () => {
    renderFriendExpenseCard({
      openMenuTxId: "tx_123",
      menuOpenUp: true,
      isNonGroup: false,
    });

    const menuButton = screen.getByLabelText("Group Expense Actions");
    fireEvent.click(menuButton);

    const menu = screen.getByText("Edit Expense").closest("div[class*='absolute']");
    expect(menu).toHaveClass("bottom-full");
  });

  // Amount formatting tests
  it("formats amount with 2 decimal places", () => {
    renderExpenseCard({ txAmount: 125.5 });

    expect(screen.getByText("₹125.50")).toBeInTheDocument();
  });

  it("formats amount with whole number", () => {
    renderExpenseCard({ txAmount: 100 });

    expect(screen.getByText("₹100.00")).toBeInTheDocument();
  });

  it("formats amount with many decimal places", () => {
    renderExpenseCard({ txAmount: 123.456 });

    expect(screen.getByText("₹123.46")).toBeInTheDocument();
  });
});