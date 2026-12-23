// =============================================================================
// frontend/tests/unit/hooks/personal-expense/usePersonalExpenseStates.test.js
// Unit tests for the personal-expense state hooks
// =============================================================================

// @vitest-environment jsdom

import { describe, it, expect, vi, beforeEach } from "vitest";
import { act, renderHook } from "@testing-library/react";
import {
  useExpenses,
  usePagination,
  useFormState,
  useModalState,
  useVoiceState,
  useRefs,
  useUser,
  usePersonalExpenseStates,
} from "../../../../src/hooks/personal-expense/usePersonalExpenseStates";

describe("useExpenses", () => {
  it("initialises with empty transactions and loading flags on", () => {
    const { result } = renderHook(() => useExpenses());
    expect(result.current.transactions).toEqual([]);
    expect(result.current.totalSpending).toBe(0);
    expect(result.current.totalCount).toBe(0);
    expect(result.current.loading).toBe(true);
    expect(result.current.txLoading).toBe(true);
  });

  it("exposes setters that mutate each slice", () => {
    const { result } = renderHook(() => useExpenses());
    act(() => {
      result.current.setTransactions([{ _id: "a" }]);
      result.current.setTotalSpending(42);
      result.current.setTotalCount(1);
      result.current.setLoading(false);
      result.current.setTxLoading(false);
    });
    expect(result.current.transactions).toEqual([{ _id: "a" }]);
    expect(result.current.totalSpending).toBe(42);
    expect(result.current.totalCount).toBe(1);
    expect(result.current.loading).toBe(false);
    expect(result.current.txLoading).toBe(false);
  });
});

describe("usePagination", () => {
  it("initialises with no more pages and no pending cursor", () => {
    const { result } = renderHook(() => usePagination());
    expect(result.current.hasMore).toBe(false);
    expect(result.current.loadingMore).toBe(false);
    expect(result.current.nextCursor).toBeNull();
  });

  it("exposes setters for each slice", () => {
    const { result } = renderHook(() => usePagination());
    act(() => {
      result.current.setHasMore(true);
      result.current.setLoadingMore(true);
      result.current.setNextCursor("cursor-1");
    });
    expect(result.current.hasMore).toBe(true);
    expect(result.current.loadingMore).toBe(true);
    expect(result.current.nextCursor).toBe("cursor-1");
  });
});

describe("useFormState", () => {
  it("initialises amount and text as empty strings", () => {
    const { result } = renderHook(() => useFormState());
    expect(result.current.amount).toBe("");
    expect(result.current.text).toBe("");
  });

  it("updates amount and text via setters", () => {
    const { result } = renderHook(() => useFormState());
    act(() => {
      result.current.setAmount("12.5");
      result.current.setText("coffee");
    });
    expect(result.current.amount).toBe("12.5");
    expect(result.current.text).toBe("coffee");
  });
});

describe("useModalState", () => {
  const getInitial = () => {
    const { result } = renderHook(() => useModalState());
    return result.current;
  };

  it("initialises every modal slice to its default", () => {
    const s = getInitial();
    expect(s.successOverlay).toBeNull();
    expect(s.deleteConfirm).toBeNull();
    expect(s.deleteOverlay).toBeNull();
    expect(s.editExpense).toBeNull();
    expect(s.editForm).toEqual({
      description: "",
      amount: "",
      date: "",
      time: "",
    });
    expect(s.openMenuTxId).toBeNull();
    expect(s.menuOpenUp).toBe(false);
    expect(s.menuOpenLeft).toBe(false);
    expect(s.viewTx).toBeNull();
    expect(s.isAtBottom).toBe(true);
  });

  it("updates every modal slice via its setter", () => {
    const { result } = renderHook(() => useModalState());
    act(() => {
      result.current.setSuccessOverlay({ ok: true });
      result.current.setDeleteConfirm({ _id: "a" });
      result.current.setDeleteOverlay({ ok: true });
      result.current.setEditExpense({ _id: "a" });
      result.current.setEditForm({ description: "d", amount: "1", date: "1", time: "1" });
      result.current.setOpenMenuTxId("a");
      result.current.setMenuOpenUp(true);
      result.current.setMenuOpenLeft(true);
      result.current.setViewTx({ _id: "a" });
      result.current.setIsAtBottom(false);
    });
    const s = result.current;
    expect(s.successOverlay).toEqual({ ok: true });
    expect(s.deleteConfirm).toEqual({ _id: "a" });
    expect(s.deleteOverlay).toEqual({ ok: true });
    expect(s.editExpense).toEqual({ _id: "a" });
    expect(s.editForm.description).toBe("d");
    expect(s.openMenuTxId).toBe("a");
    expect(s.menuOpenUp).toBe(true);
    expect(s.menuOpenLeft).toBe(true);
    expect(s.viewTx).toEqual({ _id: "a" });
    expect(s.isAtBottom).toBe(false);
  });
});

describe("useVoiceState", () => {
  it("initialises both flags to false", () => {
    const { result } = renderHook(() => useVoiceState());
    expect(result.current.isListening).toBe(false);
    expect(result.current.isProcessingVoice).toBe(false);
  });

  it("toggles both flags via setters", () => {
    const { result } = renderHook(() => useVoiceState());
    act(() => {
      result.current.setIsListening(true);
      result.current.setIsProcessingVoice(true);
    });
    expect(result.current.isListening).toBe(true);
    expect(result.current.isProcessingVoice).toBe(true);
  });
});

describe("useRefs", () => {
  it("returns three null-backed refs that hold their assigned object", () => {
    const { result } = renderHook(() => useRefs());
    expect(result.current.chatContainerRef.current).toBeNull();
    expect(result.current.bottomRef.current).toBeNull();
    expect(result.current.recognitionRef.current).toBeNull();

    act(() => {
      result.current.chatContainerRef.current = "chat";
      result.current.bottomRef.current = "bottom";
      result.current.recognitionRef.current = "recognition";
    });
    expect(result.current.chatContainerRef.current).toBe("chat");
    expect(result.current.bottomRef.current).toBe("bottom");
    expect(result.current.recognitionRef.current).toBe("recognition");
  });
});

describe("useUser", () => {
  beforeEach(() => localStorage.clear());

  it("initialises with null user and null userId when nothing is stored", () => {
    const { result } = renderHook(() => useUser());
    expect(result.current.storedUser).toBeNull();
    expect(result.current.userId).toBeUndefined();
  });

  it("reads the stored user and derives userId from its _id", () => {
    localStorage.setItem("user", JSON.stringify({ _id: "u-1", username: "bob" }));
    const { result } = renderHook(() => useUser());
    expect(result.current.storedUser).toEqual({ _id: "u-1", username: "bob" });
    expect(result.current.userId).toBe("u-1");
  });

  it("exposes a setter that replaces the stored user", () => {
    const { result } = renderHook(() => useUser());
    act(() => {
      result.current.setStoredUser({ _id: "u-2" });
    });
    expect(result.current.storedUser).toEqual({ _id: "u-2" });
    expect(result.current.userId).toBe("u-2");
  });
});

describe("usePersonalExpenseStates (combined)", () => {
  it("returns every state group keyed by its sub-hook name", () => {
    localStorage.setItem("user", JSON.stringify({ _id: "u-1" }));
    const { result } = renderHook(() => usePersonalExpenseStates());
    expect(result.current.useExpenses.transactions).toEqual([]);
    expect(result.current.usePagination.hasMore).toBe(false);
    expect(result.current.useFormState.amount).toBe("");
    expect(result.current.useModalState.editForm.description).toBe("");
    expect(result.current.useVoiceState.isListening).toBe(false);
    expect(result.current.useRefs.chatContainerRef).toBeTruthy();
    expect(result.current.useUser.userId).toBe("u-1");
  });
});
