// @vitest-environment jsdom

// =============================================================================
// frontend/tests/unit/controllers/transaction-history/paid.test.js
// -----------------------------------------------------------------------------
// Unit tests for the paid controller hooks
// =============================================================================

import { describe, it, expect, vi, beforeEach } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { useAppendTransaction, useConfirmPaid, useHandlePaid } from "../../../../src/controllers/transaction-history/paid";

// Mock dependencies
vi.mock("react-hot-toast", () => ({
  toast: {
    error: vi.fn(),
    success: vi.fn(),
  },
}));

import { toast } from "react-hot-toast";

describe("useAppendTransaction", () => {
  const setTransactions = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns appendTransaction function", () => {
    const { result } = renderHook(() =>
      useAppendTransaction(setTransactions)
    );
    expect(typeof result.current.appendTransaction).toBe("function");
  });

  it("does nothing when expense is null or undefined", () => {
    const { result } = renderHook(() =>
      useAppendTransaction(setTransactions)
    );

    act(() => {
      result.current.appendTransaction(null);
    });

    expect(setTransactions).not.toHaveBeenCalled();

    act(() => {
      result.current.appendTransaction(undefined);
    });

    expect(setTransactions).not.toHaveBeenCalled();
  });

  it("appends expense to transactions array", () => {
    const { result } = renderHook(() =>
      useAppendTransaction(setTransactions)
    );

    const expense = { _id: "tx_1", title: "Lunch", amount: 500 };

    act(() => {
      result.current.appendTransaction(expense);
    });

    expect(setTransactions).toHaveBeenCalledWith(expect.any(Function));
    const updaterFn = setTransactions.mock.calls[0][0];
    expect(updaterFn([expense])).toEqual([expense]);
  });

  it("prevents duplicate expenses by _id", () => {
    const { result } = renderHook(() =>
      useAppendTransaction(setTransactions)
    );

    const existingExpense = { _id: "tx_1", title: "Lunch", amount: 500 };
    const newExpense = { _id: "tx_1", title: "Updated Lunch", amount: 600 };

    act(() => {
      result.current.appendTransaction(newExpense);
    });

    expect(setTransactions).toHaveBeenCalledTimes(1);
    const updaterFn = setTransactions.mock.calls[0][0];
    const updatedResult = updaterFn([existingExpense]);
    expect(updatedResult).toEqual([existingExpense]);
  });

  it("adds new expense when _id is different", () => {
    const { result } = renderHook(() =>
      useAppendTransaction(setTransactions)
    );

    const existingExpense = { _id: "tx_1", title: "Lunch", amount: 500 };
    const newExpense = { _id: "tx_2", title: "Dinner", amount: 800 };

    act(() => {
      result.current.appendTransaction(newExpense);
    });

    expect(setTransactions).toHaveBeenCalledTimes(1);
    const updaterFn = setTransactions.mock.calls[0][0];
    const updatedResult = updaterFn([existingExpense]);
    expect(updatedResult).toEqual([existingExpense, newExpense]);
  });
});

describe("useConfirmPaid", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns confirmPaid function", () => {
    const setShowPaidConfirm = vi.fn();
    const { result } = renderHook(() =>
      useConfirmPaid(100, "Test note", setShowPaidConfirm)
    );
    expect(typeof result.current.confirmPaid).toBe("function");
  });

  it("shows error when amount is empty string", () => {
    const setShowPaidConfirm = vi.fn();
    const { result } = renderHook(() =>
      useConfirmPaid("", "Test note", setShowPaidConfirm)
    );

    act(() => {
      result.current.confirmPaid();
    });

    expect(toast.error).toHaveBeenCalledWith("Please enter a valid amount to pay.");
    expect(toast.error).toHaveBeenCalledTimes(1);
    expect(setShowPaidConfirm).not.toHaveBeenCalled();
  });

  it("shows error when amount is 0", () => {
    const setShowPaidConfirm = vi.fn();
    const { result } = renderHook(() =>
      useConfirmPaid(0, "Test note", setShowPaidConfirm)
    );

    act(() => {
      result.current.confirmPaid();
    });

    expect(toast.error).toHaveBeenCalledWith("Please enter a valid amount to pay.");
    expect(setShowPaidConfirm).not.toHaveBeenCalled();
  });

  it("shows error when text is empty string", () => {
    const setShowPaidConfirm = vi.fn();
    const { result } = renderHook(() =>
      useConfirmPaid(100, "", setShowPaidConfirm)
    );

    act(() => {
      result.current.confirmPaid();
    });

    expect(toast.error).toHaveBeenCalledWith("Please enter a valid note.");
    expect(setShowPaidConfirm).not.toHaveBeenCalled();
  });

  it("shows error when text is only spaces", () => {
    const setShowPaidConfirm = vi.fn();
    const { result } = renderHook(() =>
      useConfirmPaid(100, "   ", setShowPaidConfirm)
    );

    act(() => {
      result.current.confirmPaid();
    });

    expect(toast.error).toHaveBeenCalledWith("Please enter a valid note.");
    expect(setShowPaidConfirm).not.toHaveBeenCalled();
  });

  it("shows error when amount exceeds 500000", () => {
    const setShowPaidConfirm = vi.fn();
    const { result } = renderHook(() =>
      useConfirmPaid(500001, "Test note", setShowPaidConfirm)
    );

    act(() => {
      result.current.confirmPaid();
    });

    expect(toast.error).toHaveBeenCalledWith("Amount cannot be more than 5,00,000");
    expect(setShowPaidConfirm).not.toHaveBeenCalled();
  });

  it("calls setShowPaidConfirm when validation passes", () => {
    const setShowPaidConfirm = vi.fn();
    const { result } = renderHook(() =>
      useConfirmPaid(100, "Paid for lunch", setShowPaidConfirm)
    );

    act(() => {
      result.current.confirmPaid();
    });

    expect(setShowPaidConfirm).toHaveBeenCalledWith(true);
    expect(toast.error).not.toHaveBeenCalled();
  });

  it("uses absolute value of amount", () => {
    const setShowPaidConfirm = vi.fn();
    const { result } = renderHook(() =>
      useConfirmPaid(-100, "Test note", setShowPaidConfirm)
    );

    act(() => {
      result.current.confirmPaid();
    });

    expect(setShowPaidConfirm).toHaveBeenCalledWith(true);
  });

  it("handles negative amount exceeding limit (should work with Math.abs)", () => {
    const setShowPaidConfirm = vi.fn();
    const { result } = renderHook(() =>
      useConfirmPaid(-500001, "Test note", setShowPaidConfirm)
    );

    act(() => {
      result.current.confirmPaid();
    });

    expect(toast.error).toHaveBeenCalledWith("Amount cannot be more than 5,00,000");
  });
});

describe("useHandlePaid", () => {
  const mockApi = {
    post: vi.fn(),
  };
  const storedUser = { email: "user@test.com" };
  const friendName = { email: "friend@test.com", fcmToken: "token123" };
  const userId = "user_123";

  const createHook = (
    amount = 100,
    text = "Test note",
    appendTransaction = vi.fn(),
    setShowPaidConfirm = vi.fn(),
    setLoading = vi.fn(),
    setNetBalance = vi.fn(),
    setSuccessOverlay = vi.fn(),
    setAmount = vi.fn(),
    setText = vi.fn()
  ) => {
    return renderHook(() =>
      useHandlePaid(
        mockApi,
        storedUser,
        friendName,
        userId,
        amount,
        text,
        appendTransaction,
        setShowPaidConfirm,
        setLoading,
        setNetBalance,
        setSuccessOverlay,
        setAmount,
        setText
      )
    );
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns handlePaid function", () => {
    const { result } = createHook();
    expect(typeof result.current.handlePaid).toBe("function");
  });

  it("closes the confirmation modal on start", async () => {
    const setShowPaidConfirm = vi.fn();
    mockApi.post.mockResolvedValue({
      data: { expense: { _id: "tx_1" } }, // no balances to trigger early return
    });
    const { result } = createHook(100, "Test", vi.fn(), setShowPaidConfirm);

    await act(async () => {
      await result.current.handlePaid();
    });

    expect(setShowPaidConfirm).toHaveBeenCalledWith(false);
  });

  it("sets loading to true at start", async () => {
    const setLoading = vi.fn();
    const { result } = createHook(100, "Test", vi.fn(), vi.fn(), setLoading, vi.fn(), vi.fn(), vi.fn(), vi.fn());

    mockApi.post.mockResolvedValue({
      data: { balances: { "user_123": 50 }, expense: { _id: "tx_1" } },
    });

    await act(async () => {
      await result.current.handlePaid();
    });

    expect(setLoading).toHaveBeenCalledWith(true);
    expect(setLoading).toHaveBeenLastCalledWith(false);
  });

  it("posts the correct balance update data", async () => {
    const { result } = createHook(100, "Paid lunch");

    mockApi.post.mockResolvedValue({
      data: { balances: { "user_123": -50 }, expense: { _id: "tx_1", title: "Lunch" } },
    });

    await act(async () => {
      await result.current.handlePaid();
    });

    expect(mockApi.post).toHaveBeenCalledWith(
      expect.stringContaining("/user/update-friend-balance"),
      {
        userEmail: "user@test.com",
        friendEmail: "friend@test.com",
        amount: 100,
        action: "paid",
        note: "Paid lunch",
        friendFcmToken: "token123",
      }
    );
  });

  it("uses absolute value of amount", async () => {
    const { result } = createHook(-200, "Test");

    mockApi.post.mockResolvedValue({
      data: { balances: {}, expense: { _id: "tx_1" } },
    });

    await act(async () => {
      await result.current.handlePaid();
    });

    expect(mockApi.post).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({
        amount: 200,
        action: "paid",
      })
    );
  });

  it("updates net balance from response", async () => {
    const setNetBalance = vi.fn();
    const { result } = createHook(100, "Test", vi.fn(), vi.fn(), vi.fn(), setNetBalance, vi.fn(), vi.fn(), vi.fn());

    mockApi.post.mockResolvedValue({
      data: {
        balances: { "user_123": -50 },
        expense: { _id: "tx_1" },
      },
    });

    await act(async () => {
      await result.current.handlePaid();
    });

    expect(setNetBalance).toHaveBeenCalledWith(-50);
  });

  it("appends expense from response", async () => {
    const appendTransaction = vi.fn();
    const { result } = createHook(100, "Test", appendTransaction, vi.fn(), vi.fn(), vi.fn(), vi.fn(), vi.fn(), vi.fn());

    const expense = { _id: "tx_1", title: "Lunch", amount: 100 };
    mockApi.post.mockResolvedValue({
      data: { balances: {}, expense },
    });

    await act(async () => {
      await result.current.handlePaid();
    });

    expect(appendTransaction).toHaveBeenCalledWith(expense);
  });

  it("shows success overlay with proper type and amount", async () => {
    const setSuccessOverlay = vi.fn();
    const { result } = createHook(150, "Test", vi.fn(), vi.fn(), vi.fn(), vi.fn(), setSuccessOverlay, vi.fn(), vi.fn());

    mockApi.post.mockResolvedValue({
      data: { balances: { "user_123": -100 }, expense: { _id: "tx_1" } },
    });

    await act(async () => {
      await result.current.handlePaid();
    });

    expect(setSuccessOverlay).toHaveBeenCalledWith({ type: "paid", amount: 150 });
  });

  it("calls setSuccessOverlay then clears after 2 seconds", async () => {
    vi.useFakeTimers();

    const setSuccessOverlay = vi.fn();
    const { result } = createHook(100, "Test", vi.fn(), vi.fn(), vi.fn(), vi.fn(), setSuccessOverlay, vi.fn(), vi.fn());

    mockApi.post.mockResolvedValue({
      data: { balances: { "user_123": -50 }, expense: { _id: "tx_1" } },
    });

    await act(async () => {
      await result.current.handlePaid();
    });

    expect(setSuccessOverlay).toHaveBeenCalledWith({ type: "paid", amount: 100 });

    // Fast-forward setTimeout
    await act(async () => {
      vi.advanceTimersByTime(2000);
    });

    expect(setSuccessOverlay).toHaveBeenNthCalledWith(2, null);
    vi.useRealTimers();
  });

  it("clears form fields on success", async () => {
    const setAmount = vi.fn();
    const setText = vi.fn();
    const { result } = createHook(100, "Test note", vi.fn(), vi.fn(), vi.fn(), vi.fn(), vi.fn(), setAmount, setText);

    mockApi.post.mockResolvedValue({
      data: { balances: { "user_123": -50 }, expense: { _id: "tx_1" } },
    });

    await act(async () => {
      await result.current.handlePaid();
    });

    expect(setAmount).toHaveBeenCalledWith("");
    expect(setText).toHaveBeenCalledWith("");
  });

  it("shows error toast on API failure", async () => {
    const { result } = createHook(100, "Test");

    mockApi.post.mockRejectedValue(new Error("Network error"));

    await act(async () => {
      await result.current.handlePaid();
    });

    expect(toast.error).toHaveBeenCalledWith("Error updating friend balance (paid)");
  });

  it("sets loading to false in finally block even on error", async () => {
    const setLoading = vi.fn();
    const { result } = createHook(100, "Test", vi.fn(), vi.fn(), setLoading, vi.fn(), vi.fn(), vi.fn(), vi.fn());

    mockApi.post.mockRejectedValue(new Error("Network error"));

    await act(async () => {
      await result.current.handlePaid();
    });

    expect(setLoading).toHaveBeenLastCalledWith(false);
  });

  it("works when balances are not in response", async () => {
    const setNetBalance = vi.fn();
    const appendTransaction = vi.fn();
    const { result } = createHook(
      100,
      "Test",
      appendTransaction,
      vi.fn(),
      vi.fn(),
      setNetBalance,
      vi.fn(),
      vi.fn(),
      vi.fn()
    );

    mockApi.post.mockResolvedValue({
      data: { expense: { _id: "tx_1" } }, // no balances
    });

    await act(async () => {
      await result.current.handlePaid();
    });

    expect(setNetBalance).not.toHaveBeenCalled();
    expect(appendTransaction).toHaveBeenCalled();
  });
});