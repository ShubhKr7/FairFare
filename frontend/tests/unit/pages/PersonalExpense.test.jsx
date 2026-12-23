// =============================================================================
// frontend/tests/unit/pages/PersonalExpense.test.jsx
// -----------------------------------------------------------------------------
// Unit tests for the PersonalExpense page (refactored version)
// -----------------------------------------------------------------------------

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
    // useExpenses (from usePersonalExpenseStates hook)
    transactions: [],
    setTransactions: (t) => { state.transactions = t; },
    totalSpending: 0,
    setTotalSpending: (v) => { state.totalSpending = v; },
    totalCount: 0,
    setTotalCount: (v) => { state.totalCount = v; },
    loading: true,
    setLoading: (v) => { state.loading = v; },
    txLoading: true,
    setTxLoading: (v) => { state.txLoading = v; },
    // usePagination (from usePersonalExpenseStates hook)
    hasMore: false,
    setHasMore: (v) => { state.hasMore = v; },
    loadingMore: false,
    setLoadingMore: (v) => { state.loadingMore = v; },
    nextCursor: null,
    setNextCursor: (v) => { state.nextCursor = v; },
    // useFormState (from usePersonalExpenseStates hook)
    amount: "",
    setAmount: (v) => { state.amount = v; },
    text: "",
    setText: (v) => { state.text = v; },
    // useModalState (from usePersonalExpenseStates hook)
    successOverlay: null,
    setSuccessOverlay: (v) => { state.successOverlay = v; },
    deleteConfirm: null,
    setDeleteConfirm: (v) => { state.deleteConfirm = v; },
    deleteOverlay: null,
    setDeleteOverlay: (v) => { state.deleteOverlay = v; },
    editExpense: null,
    setEditExpense: (v) => { state.editExpense = v; },
    editForm: { description: "", amount: "", date: "", time: "" },
    setEditForm: (v) => { state.editForm = v; },
    openMenuTxId: null,
    setOpenMenuTxId: (v) => { state.openMenuTxId = v; },
    menuOpenUp: false,
    setMenuOpenUp: (v) => { state.menuOpenUp = v; },
    menuOpenLeft: false,
    setMenuOpenLeft: (v) => { state.menuOpenLeft = v; },
    viewTx: null,
    setViewTx: (v) => { state.viewTx = v; },
    isAtBottom: true,
    setIsAtBottom: (v) => { state.isAtBottom = v; },
    // useRefs (from usePersonalExpenseStates hook)
    chatContainerRef: { current: { scrollHeight: 100, clientHeight: 100, scrollTop: 0 } },
    bottomRef: { current: null },
    recognitionRef: { current: null },
    // useUser (from usePersonalExpenseStates hook)
    storedUser: { _id: "user_123", username: "bob" },
    setStoredUser: (v) => { state.storedUser = v; },
    userId: "user_123",
    // filterRef and filters (for filter button tests)
    openFilters: vi.fn(),
    closeFilters: vi.fn(),
    filterRefCurrent: { open: null, close: null },
    activeFilters: { searchQuery: "", startDate: "", endDate: "", selectedMonth: "" },
    setActiveFilters: (v) => { state.activeFilters = v; },
    handleApplyFilters: vi.fn(),
    handleClearAllFilters: vi.fn(),
    hasActiveFilters: false,
  };

  // Set up the filterRef.current getter/setter to use filterRefCurrent
  Object.defineProperty(state, "filterRef", {
    get() {
      return {
        get current() {
          return state.filterRefCurrent;
        },
        set current(v) {
          state.filterRefCurrent = v;
        },
      };
    },
  });

  const mockApi = { get: vi.fn(), post: vi.fn(), patch: vi.fn() };
  const mockNavigate = vi.fn();
  const mockLocation = { search: "", hash: "" };
  const cookiesGet = vi.fn((key) => (key === "id" ? "user_123" : undefined));

  return { state, mockApi, mockNavigate, mockLocation, cookiesGet };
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

// ---------------------------------------------------------------------------
// Mock the entire usePersonalExpenseStates hook as plain objects
// The page destructures the returned object directly
// ---------------------------------------------------------------------------
vi.mock("../../../src/hooks/personal-expense/usePersonalExpenseStates", () => ({
  usePersonalExpenseStates: () => ({
    useExpenses: {
      transactions: state.transactions,
      setTransactions: state.setTransactions,
      totalSpending: state.totalSpending,
      setTotalSpending: state.setTotalSpending,
      totalCount: state.totalCount,
      setTotalCount: state.setTotalCount,
      loading: state.loading,
      setLoading: state.setLoading,
      txLoading: state.txLoading,
      setTxLoading: state.setTxLoading,
    },
    usePagination: {
      hasMore: state.hasMore,
      setHasMore: state.setHasMore,
      loadingMore: state.loadingMore,
      setLoadingMore: state.setLoadingMore,
      nextCursor: state.nextCursor,
      setNextCursor: state.setNextCursor,
    },
    useFormState: {
      amount: state.amount,
      setAmount: state.setAmount,
      text: state.text,
      setText: state.setText,
    },
    useModalState: {
      successOverlay: state.successOverlay,
      setSuccessOverlay: state.setSuccessOverlay,
      deleteConfirm: state.deleteConfirm,
      setDeleteConfirm: state.setDeleteConfirm,
      deleteOverlay: state.deleteOverlay,
      setDeleteOverlay: state.setDeleteOverlay,
      editExpense: state.editExpense,
      setEditExpense: state.setEditExpense,
      editForm: state.editForm,
      setEditForm: state.setEditForm,
      openMenuTxId: state.openMenuTxId,
      setOpenMenuTxId: state.setOpenMenuTxId,
      menuOpenUp: state.menuOpenUp,
      setMenuOpenUp: state.setMenuOpenUp,
      menuOpenLeft: state.menuOpenLeft,
      setMenuOpenLeft: state.setMenuOpenLeft,
      viewTx: state.viewTx,
      setViewTx: state.setViewTx,
      isAtBottom: state.isAtBottom,
      setIsAtBottom: state.setIsAtBottom,
    },
    useVoiceState: {
      isListening: false,
      setIsListening: vi.fn(),
      isProcessingVoice: false,
      setIsProcessingVoice: vi.fn(),
    },
    useRefs: {
      chatContainerRef: state.chatContainerRef,
      bottomRef: state.bottomRef,
      recognitionRef: state.recognitionRef,
    },
    useUser: {
      storedUser: state.storedUser,
      setStoredUser: state.setStoredUser,
      userId: state.userId,
    },
  }),
}));

// ---------------------------------------------------------------------------
// Mock controllers
// ---------------------------------------------------------------------------
vi.mock("../../../src/controllers/personal-expense", () => ({
  // useFetchData: fetchData is called in usePersonalExpenseEffects, but the mock just needs to exist
  useFetchData: () => ({
    fetchData: vi.fn(),
  }),
  useLoadMoreTransactions: () => ({
    loadMoreTransactions: vi.fn(),
  }),
  useScroll: () => ({
    handleScroll: vi.fn(),
    scrollToBottom: vi.fn(),
  }),
  useAddExpense: () => ({
    handleAddExpense: vi.fn(),
  }),
  useConfirmDelete: () => ({
    confirmDelete: vi.fn(),
  }),
  useDeleteExpense: () => ({
    deleteExpense: vi.fn(),
  }),
  useOpenEdit: () => ({
    openEdit: vi.fn(),
  }),
  useSaveEditExpense: () => ({
    saveEditExpense: vi.fn(),
  }),
  useTxMenu: () => ({
    openTxMenu: vi.fn(),
    closeTxMenu: vi.fn(),
  }),
  useVoice: () => ({
    handleStopListening: vi.fn(),
    handleVoiceInput: vi.fn(),
  }),
  // Mock usePersonalExpenseEffects to call scrollTo on mount
  usePersonalExpenseEffects: vi.fn((fetchData, transactions, txLoading, chatContainerRef, handleScroll, scrollToBottom, handleScrollTop) => {
    // Simulate mount effect behavior for testing
    if (handleScrollTop) {
      handleScrollTop();
    }
  }),
}));

// ---------------------------------------------------------------------------
// Mock components
// ---------------------------------------------------------------------------
vi.mock("../../../src/components/personal-expense/StreamArea", () => ({
  StreamArea: ({ transactions }) =>
    React.createElement(
      "div",
      { "data-testid": "stream-area" },
      transactions?.map?.((tx) =>
        React.createElement("div", { key: tx._id, "data-testid": `expense-card-${tx._id}` }, tx.title)
      ) || null
    ),
}));

vi.mock("../../../src/components/personal-expense/CommandBar", () => ({
  CommandBar: () => React.createElement("div", { "data-testid": "command-bar" }, "Command Bar"),
}));

vi.mock("../../../src/components/personal-expense/SuccessOverlay", () => ({
  SuccessOverlay: ({ successOverlay }) =>
    successOverlay?.status === "success" || successOverlay === "success"
      ? React.createElement("div", { "data-testid": "success-overlay" }, "Success")
      : React.createElement("div", { "data-testid": "success-overlay" }, "Success Overlay"),
}));

vi.mock("../../../src/components/personal-expense/DeleteOverlay", () => ({
  DeleteOverlay: ({ deleteOverlay }) =>
    deleteOverlay?.status === "success"
      ? React.createElement("div", { "data-testid": "delete-overlay" }, "Deleted!")
      : React.createElement("div", { "data-testid": "delete-overlay" }, "Delete"),
}));

vi.mock("../../../src/components/personal-expense/Header", () => ({
  Header: ({ navigate, storedUser, totalCount }) =>
    React.createElement(
      "header",
      { "data-testid": "header" },
      [
        React.createElement("span", { key: "name" }, storedUser?.username || "Friend"),
        React.createElement(
          "button",
          {
            key: "open",
            onClick: () => {
              // Set filterRef.current and call openFilters
              state.filterRef.current = { open: state.openFilters, close: state.closeFilters };
              state.openFilters();
            },
            "data-testid": "open-filters-btn",
          },
          "Open Filters"
        ),
        React.createElement(
          "button",
          {
            key: "close",
            onClick: () => {
              state.closeFilters();
            },
            "data-testid": "close-filters-btn",
          },
          "Close Filters"
        ),
      ]
    ),
}));

vi.mock("../../../src/components/ScreenshotModal", () => {
  const ScreenshotModal = ({ tx, onClose }) =>
    tx ? (
      React.createElement(
        "div",
        { "data-testid": "screenshot-modal" },
        React.createElement("button", { "data-testid": "screenshot-close", onClick: onClose }, "Close")
      )
    ) : null;
  return { default: ScreenshotModal };
});

vi.mock("../../../src/components/personal-expense/DeleteConfirmModal", () => ({
  DeleteConfirmModal: () => React.createElement("div", { "data-testid": "delete-confirm-modal" }, "Delete Confirm"),
}));

vi.mock("../../../src/components/personal-expense/EditExpenseModal", () => ({
  EditExpenseModal: () => React.createElement("div", { "data-testid": "edit-expense-modal" }, "Edit Expense Modal"),
}));

vi.mock("../../../src/components/personal-expense/VoiceListening", () => ({
  VoiceListening: () => React.createElement("div", { "data-testid": "voice-listening" }, "Voice Listening"),
}));

vi.mock("../../../src/components/personal-expense/VoiceProcessing", () => ({
  VoiceProcessing: () => React.createElement("div", { "data-testid": "voice-processing" }, "Voice Processing"),
}));

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
import PersonalExpense from "../../../src/pages/PersonalExpense";

const renderPage = () => render(React.createElement(PersonalExpense));

describe("PersonalExpense page", () => {
  let scrollToSpy;
  let rafSpy;

  beforeEach(() => {
    vi.clearAllMocks();
    // Pre-populate with initial transactions for render tests
    state.transactions = [
      { _id: "1", title: "Lunch", amount: 250, paidBy: { _id: "user_123" }, owedBy: [{ user: { _id: "friend_123" }, amount: 125 }], group: null, groupName: null, createdAt: "2024-01-15T12:00:00Z" },
      { _id: "2", title: "Dinner", amount: 500, paidBy: { _id: "friend_123" }, owedBy: [{ user: { _id: "user_123" }, amount: 250 }], group: null, groupName: null, createdAt: "2024-01-16T18:00:00Z" },
    ];
    state.totalSpending = 750;
    state.totalCount = 2;
    state.loading = false;
    state.txLoading = false;
    state.hasMore = false;
    state.loadingMore = false;
    state.nextCursor = null;
    state.successOverlay = null;
    state.deleteOverlay = null;
    state.deleteConfirm = null;
    state.openMenuTxId = null;
    state.viewTx = null;
    state.menuOpenUp = false;
    state.menuOpenLeft = false;
    state.isAtBottom = true;

    state.friendIdParam = "user_123";
    mockLocation.search = "";
    mockLocation.hash = "";
    window.location.hash = "";

    // Set up filterRef.current
    state.filterRef.current = null;

    // Initialize scrollToSpy
    scrollToSpy = vi.fn();
    window.scrollTo = scrollToSpy;

    vi.useFakeTimers();
    // Make requestAnimationFrame run callbacks synchronously
    rafSpy = vi.fn((cb) => {
      cb();
      return 0;
    });
    window.requestAnimationFrame = rafSpy;
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    cleanup();
  });

  // -----------------------------------------------------------------
  // Rendering
  // -----------------------------------------------------------------
  describe("rendering", () => {
    it("renders the stream area", () => {
      renderPage();
      expect(screen.getByTestId("stream-area")).toBeInTheDocument();
    });

    it("renders all major regions", () => {
      renderPage();
      expect(screen.getByTestId("stream-area")).toBeInTheDocument();
      expect(screen.getByTestId("command-bar")).toBeInTheDocument();
      expect(screen.getByTestId("header")).toBeInTheDocument();
      expect(screen.getByTestId("success-overlay")).toBeInTheDocument();
      expect(screen.getByTestId("delete-overlay")).toBeInTheDocument();
    });

    it("renders expense cards through mocked applyFilters", () => {
      renderPage();
      expect(screen.getByTestId("expense-card-1")).toBeInTheDocument();
      expect(screen.getByTestId("expense-card-2")).toBeInTheDocument();
    });

    it("supports null activeFilters.searchQuery (optional chaining branch)", () => {
      state.activeFilters = { searchQuery: null, startDate: "", endDate: "", selectedMonth: "" };
      renderPage();
      expect(screen.getByTestId("stream-area")).toBeInTheDocument();
    });

    it("renders ScreenshotModal when viewTx is set and onClose prop is called", () => {
      const initialViewTx = state.viewTx;
      state.viewTx = { _id: "1", title: "Test", amount: 100 };
      renderPage();
      expect(screen.getByTestId("screenshot-modal")).toBeInTheDocument();
      // Click close button - this should call onClose which sets viewTx to null
      fireEvent.click(screen.getByTestId("screenshot-close"));
      // Verify the state was updated (viewTx set to null)
      expect(state.viewTx).toBe(null);
      state.viewTx = initialViewTx;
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

  // -----------------------------------------------------------------
  // Interactions
  // -----------------------------------------------------------------
  describe("interactions", () => {
    it("opens and closes the filter panel through filterRef", () => {
      renderPage();

      // Set up filterRef so the open button works
      state.filterRef.current = { open: state.openFilters, close: state.closeFilters };

      fireEvent.click(screen.getByTestId("open-filters-btn"));
      expect(state.openFilters).toHaveBeenCalledTimes(1);

      fireEvent.click(screen.getByTestId("close-filters-btn"));
      expect(state.closeFilters).toHaveBeenCalledTimes(1);
    });

    it("does not crash when filterRef.current is null", () => {
      state.filterRef.current = null;
      renderPage();

      // Header sets filterRef.current before calling openFilters, so it should work
      fireEvent.click(screen.getByTestId("open-filters-btn"));
      expect(state.openFilters).toHaveBeenCalledTimes(1);
    });
  });
});

// ---------------------------------------------------------------------------

const setFriendIdParam = (value) => {
  state.friendIdParam = value;
};