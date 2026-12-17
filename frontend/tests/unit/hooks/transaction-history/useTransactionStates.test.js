// @vitest-environment jsdom

// =============================================================================
// frontend/tests/unit/hooks/transaction-history/useTransactionStates.test.js
// -----------------------------------------------------------------------------
// Unit tests for the useTransactionStates combined hook
// =============================================================================

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import { useTransactionStates } from "../../../../src/hooks/transaction-history/useTransactionStates";

// Mock js-cookie for useUserId hook
vi.mock("js-cookie", () => ({
  default: {
    get: vi.fn((key) => (key === "id" ? "user_123" : undefined)),
    set: vi.fn(),
    remove: vi.fn(),
  },
}));

describe("useTransactionStates hook", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    localStorage.clear();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("returns all state slices", () => {
    const { result } = renderHook(() => useTransactionStates());

    // Check all slices exist
    expect(result.current.useTransactions).toBeDefined();
    expect(result.current.useFriendState).toBeDefined();
    expect(result.current.useFormState).toBeDefined();
    expect(result.current.useLoadingState).toBeDefined();
    expect(result.current.useActivityInfoState).toBeDefined();
    expect(result.current.useModalState).toBeDefined();
    expect(result.current.useRefs).toBeDefined();
    expect(result.current.useUserId).toBeDefined();
    expect(result.current.useFilterState).toBeDefined();
  });

  describe("useTransactions", () => {
    it("initializes with empty transactions", () => {
      const { result } = renderHook(() => useTransactionStates());

      expect(result.current.useTransactions.transactions).toEqual([]);
      expect(result.current.useTransactions.hasMore).toBe(false);
      expect(result.current.useTransactions.nextCursor).toBeNull();
      expect(result.current.useTransactions.loadingMore).toBe(false);
    });

    it("provides setters for all transaction state", () => {
      const { result } = renderHook(() => useTransactionStates());

      act(() => {
        result.current.useTransactions.setTransactions([{ _id: "1", title: "Test" }]);
        result.current.useTransactions.setHasMore(true);
        result.current.useTransactions.setNextCursor("cursor_123");
        result.current.useTransactions.setLoadingMore(true);
      });

      expect(result.current.useTransactions.transactions).toHaveLength(1);
      expect(result.current.useTransactions.hasMore).toBe(true);
      expect(result.current.useTransactions.nextCursor).toBe("cursor_123");
      expect(result.current.useTransactions.loadingMore).toBe(true);
    });
  });

  describe("useFriendState", () => {
    it("initializes with default friend name and zero balance", () => {
      const { result } = renderHook(() => useTransactionStates());

      expect(result.current.useFriendState.friendName).toEqual({ username: "Select a friend" });
      expect(result.current.useFriendState.netBalance).toBe(0);
    });

    it("provides setters for friend state", () => {
      const { result } = renderHook(() => useTransactionStates());

      act(() => {
        result.current.useFriendState.setFriendName({ _id: "f1", username: "alice" });
        result.current.useFriendState.setNetBalance(100);
      });

      expect(result.current.useFriendState.friendName.username).toBe("alice");
      expect(result.current.useFriendState.netBalance).toBe(100);
    });
  });

  describe("useFormState", () => {
    it("initializes with empty amount and text", () => {
      const { result } = renderHook(() => useTransactionStates());

      expect(result.current.useFormState.amount).toBe("");
      expect(result.current.useFormState.text).toBe("");
    });

    it("provides setters for form state", () => {
      const { result } = renderHook(() => useTransactionStates());

      act(() => {
        result.current.useFormState.setAmount("50");
        result.current.useFormState.setText("Coffee");
      });

      expect(result.current.useFormState.amount).toBe("50");
      expect(result.current.useFormState.text).toBe("Coffee");
    });
  });

  describe("useLoadingState", () => {
    it("initializes loading as true", () => {
      const { result } = renderHook(() => useTransactionStates());

      expect(result.current.useLoadingState.loading).toBe(true);
    });

    it("provides setter for loading state", () => {
      const { result } = renderHook(() => useTransactionStates());

      act(() => {
        result.current.useLoadingState.setLoading(false);
      });

      expect(result.current.useLoadingState.loading).toBe(false);
    });
  });

  describe("useActivityInfoState", () => {
    it("initializes with null activity info", () => {
      const { result } = renderHook(() => useTransactionStates());

      expect(result.current.useActivityInfoState.activityInfo).toBeNull();
    });

    it("provides setter for activity info", () => {
      const { result } = renderHook(() => useTransactionStates());

      act(() => {
        result.current.useActivityInfoState.setActivityInfo({ lastActive: "2024-01-16T18:00:00Z" });
      });

      expect(result.current.useActivityInfoState.activityInfo).toEqual({ lastActive: "2024-01-16T18:00:00Z" });
    });
  });

  describe("useModalState", () => {
    it("initializes all modal states correctly", () => {
      const { result } = renderHook(() => useTransactionStates());

      const modalState = result.current.useModalState;
      expect(modalState.isMobile).toBe(window.innerWidth < 640);
      expect(modalState.isAtBottom).toBe(true);
      expect(modalState.showConfirm).toBe(false);
      expect(modalState.showPaidConfirm).toBe(false);
      expect(modalState.showReceivedConfirm).toBe(false);
      expect(modalState.showReminderConfirm).toBe(false);
      expect(modalState.successOverlay).toBeNull();
      expect(modalState.deleteConfirm).toBeNull();
      expect(modalState.deleteSuccessOverlay).toBe(false);
      expect(modalState.openMenuTxId).toBeNull();
      expect(modalState.menuOpenUp).toBe(false);
      expect(modalState.viewTx).toBeNull();
    });

    it("provides setters for all modal states", () => {
      const { result } = renderHook(() => useTransactionStates());

      act(() => {
        result.current.useModalState.setShowConfirm(true);
        result.current.useModalState.setShowPaidConfirm(true);
        result.current.useModalState.setOpenMenuTxId("tx_123");
        result.current.useModalState.setViewTx({ _id: "tx_123", title: "Test" });
      });

      expect(result.current.useModalState.showConfirm).toBe(true);
      expect(result.current.useModalState.showPaidConfirm).toBe(true);
      expect(result.current.useModalState.openMenuTxId).toBe("tx_123");
      expect(result.current.useModalState.viewTx).toEqual({ _id: "tx_123", title: "Test" });
    });

    it("initializes storedUser from localStorage", () => {
      localStorage.setItem("user", JSON.stringify({ _id: "user_123", username: "bob" }));

      const { result } = renderHook(() => useTransactionStates());

      expect(result.current.useModalState.storedUser).toEqual({ _id: "user_123", username: "bob" });
    });
  });

  describe("useRefs", () => {
    it("provides ref objects", () => {
      const { result } = renderHook(() => useTransactionStates());

      expect(result.current.useRefs.chatContainerRef).toBeDefined();
      expect(result.current.useRefs.bottomRef).toBeDefined();
      expect(result.current.useRefs.filterRef).toBeDefined();
    });

    it("ref objects have current property", () => {
      const { result } = renderHook(() => useTransactionStates());

      expect(result.current.useRefs.chatContainerRef.current).toBeNull();
      expect(result.current.useRefs.bottomRef.current).toBeNull();
      expect(result.current.useRefs.filterRef.current).toBeNull();
    });
  });

  describe("useUserId", () => {
    it("initializes userId from localStorage", () => {
      localStorage.setItem("user", JSON.stringify({ _id: "user_123", username: "bob" }));

      const { result } = renderHook(() => useTransactionStates());

      expect(result.current.useUserId.userId).toBe("user_123");
    });

    it("updates userId from cookie on mount", async () => {
      const { result } = renderHook(() => useTransactionStates());

      // The useEffect runs after render and sets userId from Cookies.get("id")
      await act(async () => {
        // Wait for the effect to complete
      });

      expect(result.current.useUserId.userId).toBe("user_123");
    });

    it("provides setter for userId", () => {
      const { result } = renderHook(() => useTransactionStates());

      act(() => {
        result.current.useUserId.setUserId("new_user_456");
      });

      expect(result.current.useUserId.userId).toBe("new_user_456");
    });
  });

  describe("useFilterState", () => {
    it("initializes with empty filters", () => {
      const { result } = renderHook(() => useTransactionStates());

      expect(result.current.useFilterState.activeFilters).toEqual({
        searchQuery: "",
        startDate: "",
        endDate: "",
        selectedMonth: "",
      });
      expect(result.current.useFilterState.hasActiveFilters).toBe(false);
    });

    it("updates filters via handleApplyFilters", () => {
      const { result } = renderHook(() => useTransactionStates());

      act(() => {
        result.current.useFilterState.handleApplyFilters({
          searchQuery: "coffee",
          startDate: "2024-01-01",
          endDate: "2024-01-31",
          selectedMonth: "2024-01",
        });
      });

      expect(result.current.useFilterState.activeFilters).toEqual({
        searchQuery: "coffee",
        startDate: "2024-01-01",
        endDate: "2024-01-31",
        selectedMonth: "2024-01",
      });
      expect(result.current.useFilterState.hasActiveFilters).toBe(true);
    });

    it("clears filters via handleClearAllFilters", () => {
      const { result } = renderHook(() => useTransactionStates());

      // First apply some filters
      act(() => {
        result.current.useFilterState.handleApplyFilters({
          searchQuery: "coffee",
        });
      });

      expect(result.current.useFilterState.hasActiveFilters).toBe(true);

      // Then clear
      act(() => {
        result.current.useFilterState.handleClearAllFilters();
      });

      expect(result.current.useFilterState.activeFilters).toEqual({
        searchQuery: "",
        startDate: "",
        endDate: "",
        selectedMonth: "",
      });
      expect(result.current.useFilterState.hasActiveFilters).toBe(false);
    });

    it("provides setActiveFilters for direct state manipulation", () => {
      const { result } = renderHook(() => useTransactionStates());

      act(() => {
        result.current.useFilterState.setActiveFilters({
          searchQuery: "direct",
          startDate: "",
          endDate: "",
          selectedMonth: "",
        });
      });

      expect(result.current.useFilterState.activeFilters.searchQuery).toBe("direct");
      expect(result.current.useFilterState.hasActiveFilters).toBe(true);
    });
  });
});