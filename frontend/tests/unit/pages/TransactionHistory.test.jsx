// =============================================================================
// frontend/tests/unit/pages/TransactionHistory.test.jsx
// -----------------------------------------------------------------------------
// Unit tests for the TransactionHistory page (all effects + branches)
// =============================================================================

// @vitest-environment jsdom

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import React from "react";
import { render, screen, fireEvent, cleanup, act } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";

// ---------------------------------------------------------------------------
// Hoisted mutable state — lets each test configure the mocked hooks
// ---------------------------------------------------------------------------
const {
  state,
  mockApi,
  mockNavigate,
  mockLocation,
  cookiesGet,
} = vi.hoisted(() => {
  const state = {
    // useTransactions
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
    // useFriendState
    friendName: { _id: "friend_123", username: "alice", profilePhotoUrl: null },
    setFriendName: vi.fn(),
    netBalance: -100,
    setNetBalance: vi.fn(),
    // useFormState
    amount: "",
    setAmount: vi.fn(),
    text: "",
    setText: vi.fn(),
    // useLoadingState
    loading: false,
    setLoading: vi.fn(),
    // useActivityInfoState
    activityInfo: { lastActive: "2024-01-16T18:00:00Z" },
    setActivityInfo: vi.fn(),
    // useModalState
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
    // useRefs
    chatContainerRef: { current: { scrollHeight: 100, clientHeight: 100, scrollTop: 0 } },
    bottomRef: { current: null },
    openFilters: vi.fn(),
    closeFilters: vi.fn(),
    filterRef: {
      get current() {
        return filterRefCurrent;
      },
      set current(v) {
        filterRefCurrent = v;
      },
    },
    // useUserId
    userId: "user_123",
    setUserId: vi.fn(),
    // useFilterState
    activeFilters: { searchQuery: "", startDate: "", endDate: "", selectedMonth: "" },
    setActiveFilters: vi.fn(),
    handleApplyFilters: vi.fn(),
    handleClearAllFilters: vi.fn(),
    hasActiveFilters: false,
    // controller-level mocks
    fetchData: vi.fn(),
    loadMoreTransactions: vi.fn(),
    openTxMenu: vi.fn(),
    handleScroll: vi.fn(),
    scrollToBottom: vi.fn(),
    handleShareTransaction: vi.fn(),
    handleShareBalance: vi.fn(),
    confirmPaid: vi.fn(),
    handlePaid: vi.fn(),
    appendTransaction: vi.fn(),
    confirmReceived: vi.fn(),
    handleReceived: vi.fn(),
    confirmSendReminder: vi.fn(),
    handleSendReminder: vi.fn(),
    confirmSettle: vi.fn(),
    handleSettleBalance: vi.fn(),
    handleConfirmYes: vi.fn(),
    handleConfirmNo: vi.fn(),
    handleDeleteExpense: vi.fn(),
    handleEditGroupExpense: vi.fn(),
    handleDeleteGroupExpense: vi.fn(),
    getBalanceDisplay: vi.fn(() => ({
      colorClass: "text-emerald-400",
      formatted: "+₹0.00",
      label: "to collect",
    })),
    getActivityText: vi.fn(() => "Active"),
  };

  let filterRefCurrent = { open: state.openFilters, close: state.closeFilters };

  const mockApi = { get: vi.fn(), post: vi.fn(), patch: vi.fn() };
  const mockNavigate = vi.fn();
  const mockLocation = { search: "", hash: "" };
  const cookiesGet = vi.fn((key) => (key === "id" ? "user_123" : undefined));

  // Reset mutable fields between tests
  state.__reset = () => {
    state.transactions = [
      { _id: "1", title: "Lunch" },
      { _id: "2", title: "Dinner" },
    ];
    state.hasMore = false;
    state.loadingMore = false;
    state.nextCursor = null;
    state.friendName = { _id: "friend_123", username: "alice", profilePhotoUrl: null };
    state.netBalance = -100;
    state.amount = "";
    state.text = "";
    state.loading = false;
    state.activityInfo = { lastActive: "2024-01-16T18:00:00Z" };
    state.isMobile = false;
    state.isAtBottom = true;
    state.storedUser = { _id: "user_123", username: "bob" };
    state.showConfirm = false;
    state.showPaidConfirm = false;
    state.showReceivedConfirm = false;
    state.showReminderConfirm = false;
    state.successOverlay = null;
    state.deleteConfirm = null;
    state.deleteSuccessOverlay = false;
    state.openMenuTxId = null;
    state.menuOpenUp = false;
    state.viewTx = null;
    state.bottomRef = { current: null };
    state.userId = "user_123";
    state.activeFilters = { searchQuery: "", startDate: "", endDate: "", selectedMonth: "" };
    state.hasActiveFilters = false;
    filterRefCurrent = { open: state.openFilters, close: state.closeFilters };
    state.chatContainerRef = { current: { scrollHeight: 100, clientHeight: 100, scrollTop: 0 } };
  };

  return { state, mockApi, mockNavigate, mockLocation, cookiesGet, filterRefSetter: { current: filterRefCurrent } };
});

// ---------------------------------------------------------------------------
// Module mocks
// ---------------------------------------------------------------------------
vi.mock("react-router-dom", () => ({
  useParams: () => ({ friendId: state.friendIdParam ?? "friend_123" }),
  useNavigate: () => mockNavigate,
  useLocation: () => mockLocation,
  Link: ({ children, to, ...rest }) => React.createElement("a", { href: to, ...rest }, children),
}));

vi.mock("js-cookie", () => ({
  default: { get: cookiesGet, set: vi.fn(), remove: vi.fn() },
}));

vi.mock("../../../src/utils/api", () => ({
  default: mockApi,
}));

vi.mock("../../../src/utils/expenseFilters", () => ({
  applyFilters: (expenses, filters) => {
    if (!filters || !Object.values(filters).some((v) => v)) return expenses;
    if (filters.searchQuery) {
      return expenses.filter((e) => e.title.toLowerCase().includes(filters.searchQuery.toLowerCase()));
    }
    return expenses;
  },
}));

vi.mock("../../../src/components/ScreenshotModal", () => ({
  default: ({ tx, onClose }) =>
    React.createElement(
      "button",
      { "data-testid": "screenshot-modal", onClick: onClose },
      tx ? "View Screenshot" : "no tx"
    ),
}));

vi.mock("../../../src/components/transaction-history/Header", () => ({
  Header: ({ friendName, onOpenFilters, onCloseFilters }) =>
    React.createElement(
      "header",
      { "data-testid": "header" },
      [
        React.createElement("span", { key: "name" }, friendName?.username || "Friend"),
        React.createElement("button", { key: "open", onClick: onOpenFilters, "data-testid": "open-filters-btn" }, "Open Filters"),
        React.createElement("button", { key: "close", onClick: onCloseFilters, "data-testid": "close-filters-btn" }, "Close Filters"),
      ]
    ),
}));

vi.mock("../../../src/components/transaction-history/BalanceTracker", () => ({
  BalanceTracker: ({ netBalance }) =>
    React.createElement("div", { "data-testid": "balance-tracker" }, `Balance: ${netBalance}`),
}));

vi.mock("../../../src/components/transaction-history/StreamArea", () => ({
  StreamArea: ({ transactions }) =>
    React.createElement(
      "div",
      { "data-testid": "stream-area" },
      transactions?.map?.((tx) =>
        React.createElement("div", { key: tx._id, "data-testid": `expense-card-${tx._id}` }, tx.title)
      ) || null
    ),
}));

vi.mock("../../../src/components/transaction-history/CommandBar", () => ({
  CommandBar: () => React.createElement("div", { "data-testid": "command-bar" }, "Command Bar"),
}));

vi.mock("../../../src/components/transaction-history/ExpenseFilters", () => ({
  default: React.forwardRef(() =>
    React.createElement("div", { "data-testid": "expense-filters" }, "Filters")
  ),
}));

vi.mock("../../../src/components/transaction-history/SuccessOverlay", () => ({
  SuccessOverlay: () => React.createElement("div", { "data-testid": "success-overlay" }, "Success"),
}));
vi.mock("../../../src/components/transaction-history/PaidModal", () => ({
  PaidModal: () => React.createElement("div", { "data-testid": "paid-modal" }, "Paid Modal"),
}));
vi.mock("../../../src/components/transaction-history/ReceivedModal", () => ({
  ReceivedModal: () => React.createElement("div", { "data-testid": "received-modal" }, "Received Modal"),
}));
vi.mock("../../../src/components/transaction-history/ReminderModal", () => ({
  ReminderModal: () => React.createElement("div", { "data-testid": "reminder-modal" }, "Reminder Modal"),
}));
vi.mock("../../../src/components/transaction-history/SettleModal", () => ({
  SettleModal: () => React.createElement("div", { "data-testid": "settle-modal" }, "Settle Modal"),
}));
vi.mock("../../../src/components/transaction-history/DeleteModal", () => ({
  DeleteModal: () => React.createElement("div", { "data-testid": "delete-modal" }, "Delete Modal"),
}));
vi.mock("../../../src/components/transaction-history/DeleteSuccessOverlay", () => ({
  DeleteSuccessOverlay: () => React.createElement("div", { "data-testid": "delete-success-overlay" }, "Delete Success"),
}));

vi.mock("../../../src/hooks/transaction-history/useTransactionStates", () => ({
  useTransactionStates: () => ({
    useTransactions: {
      transactions: state.transactions,
      setTransactions: state.setTransactions,
      hasMore: state.hasMore,
      setHasMore: state.setHasMore,
      loadingMore: state.loadingMore,
      setLoadingMore: state.setLoadingMore,
      nextCursor: state.nextCursor,
      setNextCursor: state.setNextCursor,
    },
    useFriendState: {
      friendName: state.friendName,
      setFriendName: state.setFriendName,
      netBalance: state.netBalance,
      setNetBalance: state.setNetBalance,
    },
    useFormState: {
      amount: state.amount,
      setAmount: state.setAmount,
      text: state.text,
      setText: state.setText,
    },
    useLoadingState: {
      loading: state.loading,
      setLoading: state.setLoading,
    },
    useActivityInfoState: {
      activityInfo: state.activityInfo,
      setActivityInfo: state.setActivityInfo,
    },
    useModalState: {
      isMobile: state.isMobile,
      setIsMobile: state.setIsMobile,
      isAtBottom: state.isAtBottom,
      setIsAtBottom: state.setIsAtBottom,
      storedUser: state.storedUser,
      setStoredUser: state.setStoredUser,
      showConfirm: state.showConfirm,
      setShowConfirm: state.setShowConfirm,
      showPaidConfirm: state.showPaidConfirm,
      setShowPaidConfirm: state.setShowPaidConfirm,
      showReceivedConfirm: state.showReceivedConfirm,
      setShowReceivedConfirm: state.setShowReceivedConfirm,
      showReminderConfirm: state.showReminderConfirm,
      setShowReminderConfirm: state.setShowReminderConfirm,
      successOverlay: state.successOverlay,
      setSuccessOverlay: state.setSuccessOverlay,
      deleteConfirm: state.deleteConfirm,
      setDeleteConfirm: state.setDeleteConfirm,
      deleteSuccessOverlay: state.deleteSuccessOverlay,
      setDeleteSuccessOverlay: state.setDeleteSuccessOverlay,
      openMenuTxId: state.openMenuTxId,
      setOpenMenuTxId: state.setOpenMenuTxId,
      menuOpenUp: state.menuOpenUp,
      setMenuOpenUp: state.setMenuOpenUp,
      viewTx: state.viewTx,
      setViewTx: state.setViewTx,
    },
    useRefs: {
      chatContainerRef: state.chatContainerRef,
      bottomRef: state.bottomRef,
      filterRef: state.filterRef,
    },
    useUserId: {
      userId: state.userId,
      setUserId: state.setUserId,
    },
    useFilterState: {
      activeFilters: state.activeFilters,
      setActiveFilters: state.setActiveFilters,
      handleApplyFilters: state.handleApplyFilters,
      handleClearAllFilters: state.handleClearAllFilters,
      hasActiveFilters: state.hasActiveFilters,
    },
  }),
}));

vi.mock("../../../src/controllers/transaction-history", () => ({
  useTxMenu: () => ({ openTxMenu: state.openTxMenu }),
  useScroll: () => ({ handleScroll: state.handleScroll, scrollToBottom: state.scrollToBottom }),
  useFetchData: () => ({ fetchData: state.fetchData }),
  useLoadMoreTransactions: () => ({ loadMoreTransactions: state.loadMoreTransactions }),
  useShareTransaction: () => ({ handleShareTransaction: state.handleShareTransaction }),
  useShareBalance: () => ({ handleShareBalance: state.handleShareBalance }),
  useConfirmPaid: () => ({ confirmPaid: state.confirmPaid }),
  useHandlePaid: () => ({ handlePaid: state.handlePaid }),
  useAppendTransaction: () => ({ appendTransaction: state.appendTransaction }),
  useConfirmReceived: () => ({ confirmReceived: state.confirmReceived }),
  useHandleReceived: () => ({ handleReceived: state.handleReceived }),
  useConfirmSendReminder: () => ({ confirmSendReminder: state.confirmSendReminder }),
  useHandleSendReminder: () => ({ handleSendReminder: state.handleSendReminder }),
  useConfirmSettle: () => ({ confirmSettle: state.confirmSettle }),
  useHandleSettleBalance: () => ({ handleSettleBalance: state.handleSettleBalance }),
  useHandleConfirmYes: () => ({ handleConfirmYes: state.handleConfirmYes }),
  useHandleConfirmNo: () => ({ handleConfirmNo: state.handleConfirmNo }),
  useHandleDeleteExpense: () => ({ handleDeleteExpense: state.handleDeleteExpense }),
  useHandleEditGroupExpense: () => ({ handleEditGroupExpense: state.handleEditGroupExpense }),
  useHandleDeleteGroupExpense: () => ({ handleDeleteGroupExpense: state.handleDeleteGroupExpense }),
  useGetBalanceDisplay: () => ({ getBalanceDisplay: state.getBalanceDisplay }),
  useGetActivityText: () => ({ getActivityText: state.getActivityText }),
}));

import TransactionHistory from "../../../src/pages/TransactionHistory";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const setFriendIdParam = (value) => {
  // state is shared with the react-router mock; friendIdParam is set per test
  Object.assign(state, { friendIdParam: value });
};

describe("TransactionHistory page", () => {
  let scrollToSpy;
  let rafSpy;

  beforeEach(() => {
    vi.clearAllMocks();
    state.__reset();
    state.friendIdParam = "friend_123";
    mockLocation.search = "";
    mockLocation.hash = "";
    window.location.hash = "";

    vi.useFakeTimers();
    // Make requestAnimationFrame run callbacks synchronously (deep-link effect)
    rafSpy = vi.fn((cb) => {
      cb();
      return 0;
    });
    window.requestAnimationFrame = rafSpy;

    // Silence jsdom's not-implemented window.scrollTo and track calls
    scrollToSpy = vi.fn();
    vi.spyOn(window, "scrollTo").mockImplementation(scrollToSpy);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    cleanup();
    document.getElementById("tx-card-tx_456")?.remove();
  });

  const renderPage = () => render(React.createElement(TransactionHistory));

  // -----------------------------------------------------------------
  // Rendering
  // -----------------------------------------------------------------
  describe("rendering", () => {
    it("renders the header with the friend name", () => {
      renderPage();
      expect(screen.getByTestId("header")).toBeInTheDocument();
      expect(screen.getByText("alice")).toBeInTheDocument();
    });

    it("renders all major regions", () => {
      renderPage();
      expect(screen.getByTestId("balance-tracker")).toBeInTheDocument();
      expect(screen.getByTestId("stream-area")).toBeInTheDocument();
      expect(screen.getByTestId("command-bar")).toBeInTheDocument();
      expect(screen.getByTestId("expense-filters")).toBeInTheDocument();
      expect(screen.getByTestId("screenshot-modal")).toBeInTheDocument();
    });

    it("renders the stream transactions through the mocked applyFilters", () => {
      renderPage();
      expect(screen.getByTestId("expense-card-1")).toBeInTheDocument();
      expect(screen.getByTestId("expense-card-2")).toBeInTheDocument();
    });

    it("supports null activeFilters.searchQuery (optional chaining branch)", () => {
      state.activeFilters = { searchQuery: null, startDate: "", endDate: "", selectedMonth: "" };
      renderPage();
      expect(screen.getByTestId("stream-area")).toBeInTheDocument();
    });

    it("falls back to 'Friend' when friendName is missing", () => {
      state.friendName = undefined;
      renderPage();
      expect(screen.getByText("Friend")).toBeInTheDocument();
    });
  });

  // -----------------------------------------------------------------
  // Effects
  // -----------------------------------------------------------------
  describe("mount effect", () => {
    it("scrolls to top on mount", () => {
      renderPage();
      expect(scrollToSpy).toHaveBeenCalledWith({ top: 0, left: 0, behavior: "smooth" });
    });
  });

  describe("resize effect", () => {
    it("sets isMobile to true when the window is narrow and false when wide", () => {
      renderPage();

      Object.defineProperty(window, "innerWidth", { configurable: true, value: 500 });
      fireEvent(window, new Event("resize"));
      expect(state.setIsMobile).toHaveBeenLastCalledWith(true);

      Object.defineProperty(window, "innerWidth", { configurable: true, value: 1024 });
      fireEvent(window, new Event("resize"));
      expect(state.setIsMobile).toHaveBeenLastCalledWith(false);

      Object.defineProperty(window, "innerWidth", { configurable: true, value: 1024 });
    });

    it("removes the resize listener on unmount", () => {
      const { unmount } = renderPage();

      Object.defineProperty(window, "innerWidth", { configurable: true, value: 500 });
      fireEvent(window, new Event("resize"));
      const callsBeforeUnmount = state.setIsMobile.mock.calls.length;

      unmount();
      fireEvent(window, new Event("resize"));
      expect(state.setIsMobile.mock.calls.length).toBe(callsBeforeUnmount);

      Object.defineProperty(window, "innerWidth", { configurable: true, value: 1024 });
    });
  });

  describe("shared-link redirect effect", () => {
    it("redirects to the sharer when friendId matches the logged-in user (search param)", () => {
      setFriendIdParam("user_123");
      mockLocation.search = "?sharer=sharer_123";

      renderPage();

      expect(mockNavigate).toHaveBeenCalledWith("/transaction-history/sharer_123", { replace: true });
    });

    it("keeps the tx hash when redirecting to the sharer", () => {
      setFriendIdParam("user_123");
      mockLocation.search = "?sharer=sharer_123";
      mockLocation.hash = "#tx_789";

      renderPage();

      expect(mockNavigate).toHaveBeenCalledWith("/transaction-history/sharer_123#tx_789", { replace: true });
    });

    it("reads the sharer from the hash query string when absent from search", () => {
      setFriendIdParam("user_123");
      mockLocation.search = "";
      mockLocation.hash = "#tx_789?sharer=hash_sharer";

      renderPage();

      expect(mockNavigate).toHaveBeenCalledWith("/transaction-history/hash_sharer#tx_789", { replace: true });
    });

    it("does not redirect when there is no sharer anywhere", () => {
      setFriendIdParam("user_123");
      mockLocation.search = "";
      mockLocation.hash = "#tx_789";

      renderPage();

      expect(mockNavigate).not.toHaveBeenCalled();
    });

    it("does not redirect when friendId differs from the logged-in user", () => {
      setFriendIdParam("friend_123");
      mockLocation.search = "?sharer=sharer_123";

      renderPage();

      expect(mockNavigate).not.toHaveBeenCalled();
    });
  });

  describe("fetch effect", () => {
    it("resets pagination and fetches on mount", () => {
      renderPage();

      expect(state.setHasMore).toHaveBeenCalledWith(true);
      expect(state.setNextCursor).toHaveBeenCalledWith(null);
      expect(state.fetchData).toHaveBeenCalledWith(state.storedUser, false);
    });
  });

  describe("scroll-to-bottom-on-filter-change effect", () => {
    it("scrolls to bottom when transactions exist and no filters are active", () => {
      renderPage();
      expect(state.scrollToBottom).toHaveBeenCalled();
    });

    it("does not scroll to bottom when filters are active (hash branch prevents deep-link scroll)", () => {
      state.hasActiveFilters = true;
      window.location.hash = "#tx_456"; // no matching element → deep-link branch is inert
      renderPage();
      expect(state.scrollToBottom).not.toHaveBeenCalled();
    });
  });

  describe("deep-link hash effect", () => {
    it("scrolls the matching tx card into view and clears the highlight after 3s", () => {
      const target = document.createElement("div");
      target.id = "tx-card-tx_456";
      document.body.appendChild(target);
      target.scrollIntoView = vi.fn();
      window.location.hash = "#tx_456";

      renderPage();

      expect(target.scrollIntoView).toHaveBeenCalledWith({ behavior: "smooth", block: "center" });
      expect(target.style.transition).toBe("box-shadow 0.3s ease");
      expect(target.style.boxShadow).toContain("#818cf8");

      act(() => {
        vi.advanceTimersByTime(3000);
      });
      expect(target.style.boxShadow).toBe("");
    });

    it("does nothing when no element matches the hash", () => {
      window.location.hash = "#tx_missing";
      renderPage();
      // no crash; no scroll calls from the deep-link branch
      expect(state.handleScroll).not.toHaveBeenCalled();
    });

    it("scrolls to bottom and handles scroll when there is no hash", () => {
      renderPage();
      expect(state.scrollToBottom).toHaveBeenCalled();
      expect(state.handleScroll).toHaveBeenCalled();
    });

    it("skips the effect while loading", () => {
      state.loading = true;
      state.hasActiveFilters = true; // suppress the other scrollToBottom call source
      window.location.hash = "#tx_456";
      renderPage();
      expect(state.scrollToBottom).not.toHaveBeenCalled();
      expect(state.handleScroll).not.toHaveBeenCalled();
    });

    it("skips the effect when there are no transactions", () => {
      state.transactions = [];
      state.hasActiveFilters = true;
      renderPage();
      expect(state.scrollToBottom).not.toHaveBeenCalled();
      expect(state.handleScroll).not.toHaveBeenCalled();
    });
  });

  // -----------------------------------------------------------------
  // Interactions
  // -----------------------------------------------------------------
  describe("interactions", () => {
    it("closes the screenshot popup via ScreenshotModal onClose", () => {
      state.viewTx = { _id: "tx_1", title: "Lunch" };
      renderPage();

      expect(screen.getByTestId("screenshot-modal").textContent).toBe("View Screenshot");
      fireEvent.click(screen.getByTestId("screenshot-modal"));
      expect(state.setViewTx).toHaveBeenCalledWith(null);
    });

    it("opens and closes the filter panel through filterRef", () => {
      renderPage();

      fireEvent.click(screen.getByTestId("open-filters-btn"));
      expect(state.openFilters).toHaveBeenCalledTimes(1);

      fireEvent.click(screen.getByTestId("close-filters-btn"));
      expect(state.closeFilters).toHaveBeenCalledTimes(1);
    });

    it("does not crash when filterRef.current is null", () => {
      state.filterRef.current = null;
      renderPage();

      fireEvent.click(screen.getByTestId("open-filters-btn"));
      expect(state.openFilters).not.toHaveBeenCalled();
      expect(screen.getByTestId("expense-filters")).toBeInTheDocument();
    });
  });
});
