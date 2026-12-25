// @vitest-environment jsdom

import { describe, it, expect, vi, beforeEach } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { useAddExpense } from "../../../../src/controllers/personal-expense/addExpense";

vi.mock("react-hot-toast", () => {
  const toast = {
    error: vi.fn(),
    success: vi.fn(),
    warning: vi.fn(),
    info: vi.fn(),
  };
  return { __esModule: true, default: toast, toast };
});

import { toast } from "react-hot-toast";

describe("useAddExpense controller", () => {
  const mockApi = {
    post: vi.fn(),
  };

  beforeEach(() => {
    vi.useFakeTimers();
    vi.clearAllMocks();
  });

  const renderAddExpenseHook = (initialAmount = "250", initialText = "Lunch") => {
    return renderHook(() =>
      useAddExpense(
        mockApi,
        initialAmount,
        initialText,
        vi.fn(),
        vi.fn(),
        vi.fn(),
        vi.fn(),
        vi.fn(),
        vi.fn(),
        vi.fn(),
        vi.fn()
      )
    );
  };

  it("returns handleAddExpense function", () => {
    const { result } = renderAddExpenseHook();
    expect(typeof result.current.handleAddExpense).toBe("function");
  });

  it("shows error when amount is empty string", async () => {
    const { result } = renderAddExpenseHook("", "Lunch");

    await act(async () => {
      await result.current.handleAddExpense();
    });

    expect(toast.error).toHaveBeenCalledWith("Please enter a valid amount.");
    expect(mockApi.post).not.toHaveBeenCalled();
  });

  it("shows error when amount is 0 (number)", async () => {
    const { result } = renderAddExpenseHook(0, "Lunch");

    await act(async () => {
      await result.current.handleAddExpense();
    });

    expect(toast.error).toHaveBeenCalledWith("Please enter a valid amount.");
    expect(mockApi.post).not.toHaveBeenCalled();
  });

  it("shows error when text is empty", async () => {
    const { result } = renderAddExpenseHook("250", "");

    await act(async () => {
      await result.current.handleAddExpense();
    });

    expect(toast.error).toHaveBeenCalledWith("Please enter a description.");
    expect(mockApi.post).not.toHaveBeenCalled();
  });

  it("shows error when amount exceeds 500000", async () => {
    const { result } = renderAddExpenseHook("999999", "Lunch");

    await act(async () => {
      await result.current.handleAddExpense();
    });

    expect(toast.error).toHaveBeenCalledWith("Amount cannot be more than 5,00,000");
    expect(mockApi.post).not.toHaveBeenCalled();
  });

  it("adds expense successfully when valid form submitted", async () => {
    mockApi.post.mockResolvedValueOnce({
      data: {
        _id: "1",
        title: "Lunch",
        amount: 250,
        date: "2024-01-15T12:00:00Z",
        description: "Lunch",
      },
    });

    const { result } = renderAddExpenseHook("250", "Lunch");

    await act(async () => {
      await result.current.handleAddExpense();
    });

    // Flush pending timers to cover setTimeout callback bodies
    vi.runAllTimers();

    expect(mockApi.post).toHaveBeenCalledWith(
      expect.stringContaining("/expenses/personal"),
      expect.objectContaining({
        description: expect.any(String),
        amount: expect.any(Number),
      })
    );
    expect(toast.success).toHaveBeenCalled();
  });

  it("handles error when API call fails", async () => {
    mockApi.post.mockRejectedValueOnce(new Error("Network error"));

    const { result } = renderAddExpenseHook("250", "Lunch");

    await act(async () => {
      await result.current.handleAddExpense();
    });

    // Flush pending timers to cover setTimeout callback bodies
    vi.runAllTimers();

    expect(toast.error).toHaveBeenCalledWith("Error adding expense");
  });

  it("appends new expense and updates totals via reducers", async () => {
    mockApi.post.mockResolvedValueOnce({
      data: {
        _id: "new_1",
        title: "Dinner",
        amount: 500,
        date: "2024-01-15T18:00:00Z",
        description: "Dinner",
      },
    });

    const setTransactions = vi.fn();
    const setTotalSpending = vi.fn();
    const setTotalCount = vi.fn();

    const { result } = renderHook(() =>
      useAddExpense(
        mockApi,
        "500",
        "Dinner",
        vi.fn(), // setSuccessOverlay
        vi.fn(), // setAmount
        vi.fn(), // setText
        setTransactions,
        setTotalSpending,
        setTotalCount,
        vi.fn(), // setLoading
        vi.fn() // scrollToBottom
      )
    );

    await act(async () => {
      await result.current.handleAddExpense();
    });

    // Flush pending timers to cover setTimeout callback bodies
    vi.runAllTimers();

    // Transactions reducer appends the new expense at the bottom
    const txReducer = setTransactions.mock.calls[0][0];
    const nextList = txReducer([{ _id: "exp_1" }]);
    expect(nextList).toEqual([
      { _id: "exp_1" },
      expect.objectContaining({ _id: "new_1" }),
    ]);

    // Total spending reducer adds the paid amount
    const spendingReducer = setTotalSpending.mock.calls[0][0];
    expect(spendingReducer(1000)).toBe(1500);

    // Total count reducer increments by 1
    const countReducer = setTotalCount.mock.calls[0][0];
    expect(countReducer(5)).toBe(6);
  });
});