// =============================================================================
// frontend/tests/unit/components/transaction-history/StreamArea.test.jsx
// -----------------------------------------------------------------------------
// Unit/Integration tests for the StreamArea component
// =============================================================================

// @vitest-environment jsdom

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import React from "react";
import { render, screen, fireEvent, waitFor, cleanup } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";

// Stub ExpenseCard — keep only the fields the assertions read; do NOT spread
// business-logic props (isUser, owedEntry, ...) onto the DOM element, which
// would trigger "React does not recognize the `X` prop" warnings.
vi.mock("../../../../src/components/transaction-history/ExpenseCard", () => ({
  ExpenseCard: ({ tx }) => React.createElement(
    "div",
    { "data-testid": `expense-card-${tx._id}` },
    `Expense: ${tx.title}`
  ),
}));

// Stub applyFilters
vi.mock("../../../../src/utils/expenseFilters", () => ({
  applyFilters: (expenses, filters) => {
    if (!filters || !Object.values(filters).some(v => v)) return expenses;
    // Simple mock: filter by search query if present
    if (filters.searchQuery) {
      return expenses.filter(e => e.title.toLowerCase().includes(filters.searchQuery.toLowerCase()));
    }
    return expenses;
  },
}));

import { StreamArea } from "../../../../src/components/transaction-history/StreamArea";

describe("StreamArea component", () => {
  const mockTransactions = [
    { _id: "1", title: "Lunch", amount: 250, paidBy: { _id: "user_123" }, owedBy: [{ user: { _id: "friend_123" }, amount: 125 }], group: null, groupName: null, createdAt: "2024-01-15T12:00:00Z" },
    { _id: "2", title: "Dinner", amount: 500, paidBy: { _id: "friend_123" }, owedBy: [{ user: { _id: "user_123" }, amount: 250 }], group: null, groupName: null, createdAt: "2024-01-16T18:00:00Z" },
    { _id: "3", title: "Coffee", amount: 100, paidBy: { _id: "user_123" }, owedBy: [{ user: { _id: "friend_123" }, amount: 50 }], group: "group_123", groupName: "Trip", createdAt: "2024-01-17T10:00:00Z" },
  ];

  const mockProps = {
    transactions: mockTransactions,
    loading: false,
    loadingMore: false,
    hasMore: false,
    openTxMenu: vi.fn(),
    openMenuTxId: null,
    menuOpenUp: false,
    handleShareTransaction: vi.fn(),
    handleEditGroupExpense: vi.fn(),
    handleDeleteGroupExpense: vi.fn(),
    setOpenMenuTxId: vi.fn(),
    setViewTx: vi.fn(),
    storedUser: { _id: "user_123" },
    userId: "user_123",
    friendId: "friend_123",
    getBalanceDisplay: vi.fn(() => ({ label: "You owe", amount: "100" })),
    netBalance: -100,
    handleDeleteExpense: vi.fn(),
    deleteConfirm: null,
    setDeleteConfirm: vi.fn(),
    chatContainerRef: { current: null },
    bottomRef: { current: null },
    handleScroll: vi.fn(),
    activeFilters: {},
    hasActiveFiltersProp: false,
  };

  beforeEach(() => {
    vi.clearAllMocks();
    window.scrollTo = vi.fn();
  });

  afterEach(() => {
    cleanup();
  });

  const renderStreamArea = (props = {}) => {
    return render(
      React.createElement(StreamArea, { ...mockProps, ...props })
    );
  };

  it("renders loading skeleton when loading is true", () => {
    renderStreamArea({ loading: true });

    // Loading is true, so transactions don't render yet (they render only when !loading)
    // The LoadingSkeleton component renders 3 skeleton divs
    const skeletonDiv = document.querySelector('.animate-pulse');
    expect(skeletonDiv).toBeInTheDocument();
  });

  it("renders empty state when no transactions and no active filters", () => {
    renderStreamArea({ transactions: [] });

    expect(screen.getByText("LEDGER_EMPTY")).toBeInTheDocument();
    expect(screen.getByText("Initialize transaction stream.")).toBeInTheDocument();
  });

  it("renders no results state when no transactions but has active filters", () => {
    renderStreamArea({ transactions: [], hasActiveFiltersProp: true });

    expect(screen.getByText("NO_RESULTS")).toBeInTheDocument();
    expect(screen.getByText("No expenses match your current filters.")).toBeInTheDocument();
  });

  it("renders transaction list when transactions exist", () => {
    renderStreamArea();

    expect(screen.getByTestId("expense-card-1")).toBeInTheDocument();
    expect(screen.getByTestId("expense-card-2")).toBeInTheDocument();
    expect(screen.getByTestId("expense-card-3")).toBeInTheDocument();
  });

  it("renders load more skeleton when loadingMore is true", () => {
    renderStreamArea({
      transactions: mockTransactions,
      loadingMore: true,
      hasMore: true
    });

    // Should show load more skeleton (2 skeleton divs in a flex column)
    const skeletonDivs = document.querySelectorAll('.animate-pulse');
    expect(skeletonDivs.length).toBeGreaterThan(0);
  });

  it("renders caught up indicator when hasMore is false and transactions exist", () => {
    renderStreamArea({ hasMore: false });

    expect(screen.getByText("Beginning of history")).toBeInTheDocument();
  });

  it("does not render caught up indicator when hasMore is true", () => {
    renderStreamArea({ hasMore: true });

    expect(screen.queryByText("Beginning of history")).not.toBeInTheDocument();
  });

  it("does not render caught up indicator when no transactions", () => {
    renderStreamArea({ transactions: [], hasMore: false });

    expect(screen.queryByText("Beginning of history")).not.toBeInTheDocument();
  });

  it("passes correct props to ExpenseCard", () => {
    renderStreamArea();

    const card1 = screen.getByTestId("expense-card-1");
    expect(card1).toHaveTextContent("Expense: Lunch");
  });

  it("calls handleScroll on scroll event", () => {
    renderStreamArea();

    // The onScroll handler is on the outer container div with class 'overflow-y-auto'
    const container = document.querySelector('.overflow-y-auto');
    expect(container).toBeInTheDocument();

    fireEvent.scroll(container, { target: { scrollTop: 100 } });

    // handleScroll is called via onScroll on the container
    expect(mockProps.handleScroll).toHaveBeenCalled();
  });

  it("detects active filters from activeFilters prop", () => {
    renderStreamArea({
      activeFilters: { searchQuery: "coffee" },
      hasActiveFiltersProp: false,
    });

    // Should not show empty state because it detects active filters
    expect(screen.getByTestId("expense-card-3")).toBeInTheDocument();
  });

  it("uses hasActiveFiltersProp when activeFilters is empty", () => {
    renderStreamArea({
      transactions: [],
      activeFilters: {},
      hasActiveFiltersProp: true,
    });

    expect(screen.getByText("NO_RESULTS")).toBeInTheDocument();
  });
});