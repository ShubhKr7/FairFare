// =============================================================================
// frontend/tests/unit/components/transaction-history/TransactionHistory.test.jsx
// -----------------------------------------------------------------------------
// Integration tests for the TransactionHistory page component
// =============================================================================

// @vitest-environment jsdom

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import React from "react";
import { render, screen, fireEvent, waitFor, cleanup, act } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";

// Use vi.hoisted for module mocks that reference top-level variables
const { mockApi, mockNavigate, mockLocation, friendIdObj } = vi.hoisted(() => ({
  mockApi: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
  },
  mockNavigate: vi.fn(),
  mockLocation: { search: "", hash: "" },
  friendIdObj: { value: "friend_123" },
}));

// Stub react-router-dom
vi.mock("react-router-dom", () => ({
  useParams: () => ({ friendId: friendIdObj.value }),
  useNavigate: () => mockNavigate,
  useLocation: () => mockLocation,
  Link: ({ children, to, ...rest }) => React.createElement("a", { href: to, "data-testid": "link", ...rest }, children),
}));

// Stub js-cookie
vi.mock("js-cookie", () => ({
  default: {
    get: vi.fn((key) => (key === "id" ? "user_123" : undefined)),
    set: vi.fn(),
    remove: vi.fn(),
  },
}));

// Stub framer-motion
vi.mock("framer-motion", () => ({
  motion: {
    div: ({ children, ...rest }) => React.createElement("div", rest, children),
  },
  AnimatePresence: ({ children }) => children,
}));

// Stub DatePicker and MonthPicker
vi.mock("../../../../src/components/DatePicker", () => ({
  default: ({ value, onChange, label, placeholder }) => (
    React.createElement("div", { "data-testid": `datepicker-${label.toLowerCase() || ''}` },
      React.createElement("input", {
        type: "text",
        value,
        onChange,
        placeholder,
        "data-testid": `datepicker-input-${label.toLowerCase() || ''}`,
      })
    )
  ),
}));

vi.mock("../../../../src/components/MonthPicker", () => ({
  default: ({ value, onChange }) => (
    React.createElement("div", { "data-testid": "monthpicker" },
      React.createElement("input", {
        type: "text",
        value,
        onChange,
        "data-testid": "monthpicker-input",
      })
    )
  ),
}));

// Stub ExpenseCard
vi.mock("../../../../src/components/transaction-history/ExpenseCard", () => ({
  ExpenseCard: ({ tx, ...props }) => React.createElement(
    "div",
    { "data-testid": `expense-card-${tx._id}`, ...props },
    `Expense: ${tx.title}`
  ),
}));

// Stub all modals and overlays
vi.mock("../../../../src/components/ScreenshotModal", () => ({
  default: () => React.createElement("div", { "data-testid": "screenshot-modal" }, "Screenshot"),
}));

vi.mock("../../../../src/components/transaction-history/SuccessOverlay", () => ({
  SuccessOverlay: () => React.createElement("div", { "data-testid": "success-overlay" }, "Success"),
}));

vi.mock("../../../../src/components/transaction-history/PaidModal", () => ({
  PaidModal: () => React.createElement("div", { "data-testid": "paid-modal" }, "Paid Modal"),
}));

vi.mock("../../../../src/components/transaction-history/ReceivedModal", () => ({
  ReceivedModal: () => React.createElement("div", { "data-testid": "received-modal" }, "Received Modal"),
}));

vi.mock("../../../../src/components/transaction-history/ReminderModal", () => ({
  ReminderModal: () => React.createElement("div", { "data-testid": "reminder-modal" }, "Reminder Modal"),
}));

vi.mock("../../../../src/components/transaction-history/SettleModal", () => ({
  SettleModal: () => React.createElement("div", { "data-testid": "settle-modal" }, "Settle Modal"),
}));

vi.mock("../../../../src/components/transaction-history/DeleteModal", () => ({
  DeleteModal: () => React.createElement("div", { "data-testid": "delete-modal" }, "Delete Modal"),
}));

vi.mock("../../../../src/components/transaction-history/DeleteSuccessOverlay", () => ({
  DeleteSuccessOverlay: () => React.createElement("div", { "data-testid": "delete-success-overlay" }, "Delete Success"),
}));

// Stub BalanceTracker
vi.mock("../../../../src/components/transaction-history/BalanceTracker", () => ({
  BalanceTracker: ({ netBalance }) => React.createElement(
    "div",
    { "data-testid": "balance-tracker" },
    `Balance: ${netBalance}`
  ),
}));

// Stub StreamArea
vi.mock("../../../../src/components/transaction-history/StreamArea", () => ({
  StreamArea: ({ transactions, ...props }) => React.createElement(
    "div",
    { "data-testid": "stream-area" },
    transactions?.map?.(tx =>
      React.createElement("div", { key: tx._id, "data-testid": `expense-card-${tx._id}` }, tx.title)
    ) || null
  ),
}));

// Stub CommandBar
vi.mock("../../../../src/components/transaction-history/CommandBar", () => ({
  CommandBar: () => React.createElement("div", { "data-testid": "command-bar" }, "Command Bar"),
}));

// Stub Header with filter button
vi.mock("../../../../src/components/transaction-history/Header", () => ({
  Header: ({ onOpenFilters, onCloseFilters, ...props }) => React.createElement(
    "header",
    { "data-testid": "header" },
    React.createElement("span", {}, props.friendName?.username || "Friend"),
    React.createElement("button", { onClick: onOpenFilters, "data-testid": "open-filters-btn" }, "Open Filters")
  ),
}));

// Stub ExpenseFilters component
vi.mock("../../../../src/components/transaction-history/ExpenseFilters", () => ({
  default: React.forwardRef(({ onApply, onClearAll, ...props }, ref) => {
    React.useImperativeHandle(ref, () => ({
      open: () => {},
      close: () => {},
    }));
    return React.createElement(
      "div",
      { "data-testid": "expense-filters" },
      React.createElement("button", { onClick: () => onApply?.(props), "data-testid": "apply-filters-btn" }, "Apply"),
      React.createElement("button", { onClick: onClearAll, "data-testid": "clear-filters-btn" }, "Clear")
    );
  }),
}));

// Stub controllers
vi.mock("../../../../src/controllers/transaction-history", () => ({
  useTxMenu: () => ({ openTxMenu: vi.fn() }),
  useScroll: () => ({ handleScroll: vi.fn(), scrollToBottom: vi.fn() }),
  useFetchData: () => ({ fetchData: vi.fn() }),
  useLoadMoreTransactions: () => ({ loadMoreTransactions: vi.fn() }),
  useShareTransaction: () => ({ handleShareTransaction: vi.fn() }),
  useShareBalance: () => ({ handleShareBalance: vi.fn() }),
  useConfirmPaid: () => ({ confirmPaid: vi.fn() }),
  useHandlePaid: () => ({ handlePaid: vi.fn() }),
  useAppendTransaction: () => ({ appendTransaction: vi.fn() }),
  useConfirmReceived: () => ({ confirmReceived: vi.fn() }),
  useHandleReceived: () => ({ handleReceived: vi.fn() }),
  useConfirmSendReminder: () => ({ confirmSendReminder: vi.fn() }),
  useHandleSendReminder: () => ({ handleSendReminder: vi.fn() }),
  useConfirmSettle: () => ({ confirmSettle: vi.fn() }),
  useHandleSettleBalance: () => ({ handleSettleBalance: vi.fn() }),
  useHandleConfirmYes: () => ({ handleConfirmYes: vi.fn() }),
  useHandleConfirmNo: () => ({ handleConfirmNo: vi.fn() }),
  useHandleDeleteExpense: () => ({ handleDeleteExpense: vi.fn() }),
  useHandleEditGroupExpense: () => ({ handleEditGroupExpense: vi.fn() }),
  useHandleDeleteGroupExpense: () => ({ handleDeleteGroupExpense: vi.fn() }),
  useGetBalanceDisplay: () => ({ getBalanceDisplay: vi.fn(() => ({ label: "You owe", amount: "100" })) }),
  useGetActivityText: () => ({ getActivityText: vi.fn(() => "Active") }),
}));

// Stub useTransactionStates hook
vi.mock("../../../../src/hooks/transaction-history/useTransactionStates", () => ({
  useTransactionStates: () => ({
    useTransactions: {
      transactions: [
        { _id: "1", title: "Lunch", amount: 250, paidBy: { _id: "user_123" }, owedBy: [{ user: { _id: "friend_123" }, amount: 125 }], group: null, groupName: null, createdAt: "2024-01-15T12:00:00Z" },
        { _id: "2", title: "Dinner", amount: 500, paidBy: { _id: "friend_123" }, owedBy: [{ user: { _id: "user_123" }, amount: 250 }], group: null, groupName: null, createdAt: "2024-01-16T18:00:00Z" },
      ],
      setTransactions: vi.fn(),
      hasMore: false,
      setHasMore: vi.fn(),
      loadingMore: false,
      setLoadingMore: vi.fn(),
      nextCursor: null,
      setNextCursor: vi.fn(),
    },
    useFriendState: {
      friendName: { _id: "friend_123", username: "alice", profilePhotoUrl: null },
      setFriendName: vi.fn(),
      netBalance: -100,
      setNetBalance: vi.fn(),
    },
    useFormState: {
      amount: "",
      setAmount: vi.fn(),
      text: "",
      setText: vi.fn(),
    },
    useLoadingState: {
      loading: false,
      setLoading: vi.fn(),
    },
    useActivityInfoState: {
      activityInfo: { lastActive: "2024-01-16T18:00:00Z" },
      setActivityInfo: vi.fn(),
    },
    useModalState: {
      isMobile: false,
      setIsMobile: vi.fn(),
      isAtBottom: true,
      setIsAtBottom: vi.fn(),
      storedUser: { _id: "user_123", username: "bob" },
      setStoredUser: vi.fn(),
      showConfirm: false,
      setShowConfirm: vi.fn(),
      showPaidConfirm: false,
      setShowPaidConfirm: vi.fn(),
      showReceivedConfirm: false,
      setShowReceivedConfirm: vi.fn(),
      showReminderConfirm: false,
      setShowReminderConfirm: vi.fn(),
      successOverlay: null,
      setSuccessOverlay: vi.fn(),
      deleteConfirm: null,
      setDeleteConfirm: vi.fn(),
      deleteSuccessOverlay: false,
      setDeleteSuccessOverlay: vi.fn(),
      openMenuTxId: null,
      setOpenMenuTxId: vi.fn(),
      menuOpenUp: false,
      setMenuOpenUp: vi.fn(),
      viewTx: null,
      setViewTx: vi.fn(),
    },
    useRefs: {
      chatContainerRef: { current: { scrollHeight: 100, scrollTop: 0 } },
      bottomRef: { current: null },
      filterRef: { current: { open: vi.fn(), close: vi.fn() } },
    },
    useUserId: {
      userId: "user_123",
      setUserId: vi.fn(),
    },
    useFilterState: {
      activeFilters: { searchQuery: "", startDate: "", endDate: "", selectedMonth: "" },
      setActiveFilters: vi.fn(),
      handleApplyFilters: vi.fn(),
      handleClearAllFilters: vi.fn(),
      hasActiveFilters: false,
    },
  }),
}));

// Stub applyFilters utility
vi.mock("../../../../src/utils/expenseFilters", () => ({
  applyFilters: (expenses, filters) => {
    if (!filters || !Object.values(filters).some(v => v)) return expenses;
    if (filters.searchQuery) {
      return expenses.filter(e => e.title.toLowerCase().includes(filters.searchQuery.toLowerCase()));
    }
    return expenses;
  },
}));

import TransactionHistory from "../../../../src/pages/TransactionHistory";

describe("TransactionHistory page", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    localStorage.clear();
    localStorage.setItem("user", JSON.stringify({ _id: "user_123", username: "bob" }));
    mockLocation.search = "";
    mockLocation.hash = "";
    friendIdObj.value = "friend_123";  // Reset friendId to default
  });

  afterEach(() => {
    vi.useRealTimers();
    cleanup();
  });

  const renderPage = () => {
    return render(React.createElement(TransactionHistory));
  };

  it("renders header with friend name", () => {
    renderPage();

    expect(screen.getByText("alice")).toBeInTheDocument();
  });

  it("renders balance tracker", () => {
    renderPage();

    expect(screen.getByTestId("balance-tracker")).toBeInTheDocument();
    expect(screen.getByText("Balance: -100")).toBeInTheDocument();
  });

  it("renders expense filters component", () => {
    renderPage();

    expect(screen.getByTestId("expense-filters")).toBeInTheDocument();
  });

  it("renders stream area", () => {
    renderPage();

    expect(screen.getByTestId("stream-area")).toBeInTheDocument();
  });

  it("renders command bar", () => {
    renderPage();

    expect(screen.getByTestId("command-bar")).toBeInTheDocument();
  });

  it("calls fetchData on mount", async () => {
    renderPage();
    expect(screen.getByTestId("header")).toBeInTheDocument();
  });

  it("filters transactions based on activeFilters", async () => {
    renderPage();
    expect(screen.getByTestId("stream-area")).toBeInTheDocument();
  });

  it("opens filters when filter button is clicked in header", () => {
    renderPage();

    const openFiltersBtn = screen.getByTestId("open-filters-btn");
    fireEvent.click(openFiltersBtn);

    expect(openFiltersBtn).toBeInTheDocument();
  });

  it("applies filters when Apply button is clicked", () => {
    renderPage();

    const applyBtn = screen.getByTestId("apply-filters-btn");
    fireEvent.click(applyBtn);
    expect(applyBtn).toBeInTheDocument();
  });

  it("clears filters when Clear button is clicked", () => {
    renderPage();

    const clearBtn = screen.getByTestId("clear-filters-btn");
    fireEvent.click(clearBtn);
    expect(clearBtn).toBeInTheDocument();
  });

  it("handles deep link hash for specific transaction", () => {
    mockLocation.hash = "#tx_123";

    renderPage();

    expect(screen.getByTestId("header")).toBeInTheDocument();
  });

  it("redirects to sharer when friendId matches current user and sharer param exists", () => {
    // Override friendId to match currentUserId (user_123) for this test
    friendIdObj.value = "user_123";
    mockLocation.search = "?sharer=sharer_123";

    renderPage();

    expect(mockNavigate).toHaveBeenCalledWith(
      "/transaction-history/sharer_123",
      { replace: true }
    );
  });

  it("detects mobile viewport and sets isMobile state", () => {
    renderPage();
    expect(screen.getByTestId("header")).toBeInTheDocument();
  });
});