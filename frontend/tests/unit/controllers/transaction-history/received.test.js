// @vitest-environment jsdom

// =============================================================================
// frontend/tests/unit/controllers/transaction-history/received.test.js
// -----------------------------------------------------------------------------
// Unit tests for the received controller hooks
// =============================================================================

import { describe, it, expect, vi, beforeEach } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { useConfirmReceived, useHandleReceived } from "../../../../src/controllers/transaction-history/received";

// Mock dependencies
vi.mock("react-hot-toast", () => ({
  toast: {
    error: vi.fn(),
    success: vi.fn(),
  },
}));

import { toast } from "react-hot-toast";

describe("useConfirmReceived", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns confirmReceived function", () => {
    const setShowReceivedConfirm = vi.fn();
    const { result } = renderHook(() =>
      useConfirmReceived(100, "Test note", setShowReceivedConfirm)
    );
    expect(typeof result.current.confirmReceived).toBe("function");
  });

  it("shows error when amount is empty string", () => {
    const setShowReceivedConfirm = vi.fn();
    const { result } = renderHook(() =>
      useConfirmReceived("", "Test note", setShowReceivedConfirm)
    );

    act(() => {
      result.current.confirmReceived();
    });

    expect(toast.error).toHaveBeenCalledWith("Please enter a valid amount to receive.");
    expect(toast.error).toHaveBeenCalledTimes(1);
    expect(setShowReceivedConfirm).not.toHaveBeenCalled();
  });

  it("shows error when amount is 0", () => {
    const setShowReceivedConfirm = vi.fn();
    const { result } = renderHook(() =>
      useConfirmReceived(0, "Test note", setShowReceivedConfirm)
    );

    act(() => {
      result.current.confirmReceived();
    });

    expect(toast.error).toHaveBeenCalledWith("Please enter a valid amount to receive.");
    expect(setShowReceivedConfirm).not.toHaveBeenCalled();
  });

  it("shows error when text is empty string", () => {
    const setShowReceivedConfirm = vi.fn();
    const { result } = renderHook(() =>
      useConfirmReceived(100, "", setShowReceivedConfirm)
    );

    act(() => {
      result.current.confirmReceived();
    });

    expect(toast.error).toHaveBeenCalledWith("Please enter a valid note.");
    expect(setShowReceivedConfirm).not.toHaveBeenCalled();
  });

  it("shows error when text is only spaces", () => {
    const setShowReceivedConfirm = vi.fn();
    const { result } = renderHook(() =>
      useConfirmReceived(100, "   ", setShowReceivedConfirm)
    );

    act(() => {
      result.current.confirmReceived();
    });

    expect(toast.error).toHaveBeenCalledWith("Please enter a valid note.");
    expect(setShowReceivedConfirm).not.toHaveBeenCalled();
  });

  it("shows error when amount exceeds 500000", () => {
    const setShowReceivedConfirm = vi.fn();
    const { result } = renderHook(() =>
      useConfirmReceived(500001, "Test note", setShowReceivedConfirm)
    );

    act(() => {
      result.current.confirmReceived();
    });

    expect(toast.error).toHaveBeenCalledWith("Amount cannot be more than 5,00,000");
    expect(setShowReceivedConfirm).not.toHaveBeenCalled();
  });

  it("calls setShowReceivedConfirm when validation passes", () => {
    const setShowReceivedConfirm = vi.fn();
    const { result } = renderHook(() =>
      useConfirmReceived(100, "Received payment", setShowReceivedConfirm)
    );

    act(() => {
      result.current.confirmReceived();
    });

    expect(setShowReceivedConfirm).toHaveBeenCalledWith(true);
    expect(toast.error).not.toHaveBeenCalled();
  });

  it("uses absolute value of amount", () => {
    const setShowReceivedConfirm = vi.fn();
    const { result } = renderHook(() =>
      useConfirmReceived(-100, "Test note", setShowReceivedConfirm)
    );

    act(() => {
      result.current.confirmReceived();
    });

    expect(setShowReceivedConfirm).toHaveBeenCalledWith(true);
  });

  it("handles negative amount exceeding limit (should work with Math.abs)", () => {
    const setShowReceivedConfirm = vi.fn();
    const { result } = renderHook(() =>
      useConfirmReceived(-500001, "Test note", setShowReceivedConfirm)
    );

    act(() => {
      result.current.confirmReceived();
    });

    expect(toast.error).toHaveBeenCalledWith("Amount cannot be more than 5,00,000");
  });
});

describe("useHandleReceived", () => {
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
    setShowReceivedConfirm = vi.fn(),
    setLoading = vi.fn(),
    setNetBalance = vi.fn(),
    setSuccessOverlay = vi.fn(),
    setAmount = vi.fn(),
    setText = vi.fn()
  ) => {
    return renderHook(() =>
      useHandleReceived(
        mockApi,
        storedUser,
        friendName,
        userId,
        amount,
        text,
        appendTransaction,
        setShowReceivedConfirm,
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

  it("returns handleReceived function", () => {
    const { result } = createHook();
    expect(typeof result.current.handleReceived).toBe("function");
  });

  it("closes the confirmation modal on start", async () => {
    const setShowReceivedConfirm = vi.fn();
    mockApi.post.mockResolvedValue({
      data: { expense: { _id: "tx_1" } },
    });
    const { result } = createHook(100, "Test", vi.fn(), setShowReceivedConfirm);

    await act(async () => {
      await result.current.handleReceived();
    });

    expect(setShowReceivedConfirm).toHaveBeenCalledWith(false);
  });

  it("sets loading to true at start", async () => {
    const setLoading = vi.fn();
    const { result } = createHook(100, "Test", vi.fn(), vi.fn(), setLoading, vi.fn(), vi.fn(), vi.fn(), vi.fn());

    mockApi.post.mockResolvedValue({
      data: { balances: { "user_123": 50 }, expense: { _id: "tx_1" } },
    });

    await act(async () => {
      await result.current.handleReceived();
    });

    expect(setLoading).toHaveBeenCalledWith(true);
    expect(setLoading).toHaveBeenLastCalledWith(false);
  });

  it("posts the correct balance update data", async () => {
    const { result } = createHook(100, "Received lunch");

    mockApi.post.mockResolvedValue({
      data: { balances: { "user_123": -50 }, expense: { _id: "tx_1", title: "Lunch" } },
    });

    await act(async () => {
      await result.current.handleReceived();
    });

    expect(mockApi.post).toHaveBeenCalledWith(
      expect.stringContaining("/user/update-friend-balance"),
      {
        userEmail: "user@test.com",
        friendEmail: "friend@test.com",
        amount: 100,
        action: "received",
        note: "Received lunch",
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
      await result.current.handleReceived();
    });

    expect(mockApi.post).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({
        amount: 200,
        action: "received",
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
      await result.current.handleReceived();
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
      await result.current.handleReceived();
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
      await result.current.handleReceived();
    });

    expect(setSuccessOverlay).toHaveBeenCalledWith({ type: "received", amount: 150 });
  });

  it("calls setSuccessOverlay then clears after 2 seconds", async () => {
    vi.useFakeTimers();

    const setSuccessOverlay = vi.fn();
    const { result } = createHook(100, "Test", vi.fn(), vi.fn(), vi.fn(), vi.fn(), setSuccessOverlay, vi.fn(), vi.fn());

    mockApi.post.mockResolvedValue({
      data: { balances: { "user_123": -50 }, expense: { _id: "tx_1" } },
    });

    await act(async () => {
      await result.current.handleReceived();
    });

    expect(setSuccessOverlay).toHaveBeenCalledWith({ type: "received", amount: 100 });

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
      await result.current.handleReceived();
    });

    expect(setAmount).toHaveBeenCalledWith("");
    expect(setText).toHaveBeenCalledWith("");
  });

  it("shows error toast on API failure", async () => {
    const { result } = createHook(100, "Test");

    mockApi.post.mockRejectedValue(new Error("Network error"));

    await act(async () => {
      await result.current.handleReceived();
    });

    expect(toast.error).toHaveBeenCalledWith("Error updating friend balance (received)");
  });

  it("sets loading to false in finally block even on error", async () => {
    const setLoading = vi.fn();
    const { result } = createHook(100, "Test", vi.fn(), vi.fn(), setLoading, vi.fn(), vi.fn(), vi.fn(), vi.fn());

    mockApi.post.mockRejectedValue(new Error("Network error"));

    await act(async () => {
      await result.current.handleReceived();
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
      data: { expense: { _id: "tx_1" } },
    });

    await act(async () => {
      await result.current.handleReceived();
    });

    expect(setNetBalance).not.toHaveBeenCalled();
    expect(appendTransaction).toHaveBeenCalled();
  });
});