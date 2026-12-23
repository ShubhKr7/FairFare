// @vitest-environment jsdom

import { describe, it, expect, vi, beforeEach } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { useDeleteExpense, useConfirmDelete } from "../../../../src/controllers/personal-expense/deleteExpense";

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

describe("useDeleteExpense controller", () => {
  const mockApi = {
    delete: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  const renderDeleteExpenseHook = (initialDeleteConfirm = { _id: "exp_1", amount: 250 }) => {
    return renderHook(() =>
      useDeleteExpense(
        mockApi,
        initialDeleteConfirm,
        vi.fn(), // setDeleteConfirm
        vi.fn(), // setTransactions
        vi.fn(), // setTotalSpending
        vi.fn(), // setTotalCount
        vi.fn()  // setDeleteOverlay
      )
    );
  };

  it("returns confirmDelete function from useConfirmDelete", () => {
    const setDeleteConfirm = vi.fn();
    const { result } = renderHook(() => useConfirmDelete(setDeleteConfirm));
    expect(typeof result.current.confirmDelete).toBe("function");

    act(() => {
      result.current.confirmDelete({ _id: "exp_1" });
    });
    expect(setDeleteConfirm).toHaveBeenCalledWith({ _id: "exp_1" });
  });

  it("does nothing if deleteConfirm is null", async () => {
    const { result } = renderHook(() =>
      useDeleteExpense(
        mockApi,
        null,
        vi.fn(),
        vi.fn(),
        vi.fn(),
        vi.fn(),
        vi.fn()
      )
    );

    await act(async () => {
      await result.current.deleteExpense();
    });

    expect(mockApi.delete).not.toHaveBeenCalled();
  });

  it("handles delete error with custom error response message", async () => {
    mockApi.delete.mockRejectedValueOnce({
      response: {
        data: {
          message: "Custom Purge Error",
        },
      },
    });

    const setDeleteOverlay = vi.fn();
    const { result } = renderHook(() =>
      useDeleteExpense(
        mockApi,
        { _id: "exp_1", amount: 250 },
        vi.fn(),
        vi.fn(),
        vi.fn(),
        vi.fn(),
        setDeleteOverlay
      )
    );

    await act(async () => {
      await result.current.deleteExpense();
    });

    expect(setDeleteOverlay).toHaveBeenCalledWith({
      status: "error",
      message: "Custom Purge Error",
    });
  });

  it("deletes expense and removes from transactions list", async () => {
    mockApi.delete.mockResolvedValueOnce(undefined);

    const { result } = renderDeleteExpenseHook();

    await act(async () => {
      await result.current.deleteExpense();
    });

    expect(mockApi.delete).toHaveBeenCalledWith(
      expect.stringContaining("/expenses/personal/exp_1")
    );
  });

  it("handles delete when deleteConfirm is null", async () => {
    const { result } = renderDeleteExpenseHook(null);

    await act(async () => {
      await result.current.deleteExpense();
    });

    expect(mockApi.delete).not.toHaveBeenCalled();
  });

  it("adjusts totals on successful delete", async () => {
    const setTotalCount = vi.fn();
    const { result } = renderHook(() =>
      useDeleteExpense(
        mockApi,
        { _id: "exp_1", amount: 250 },
        vi.fn(), // setDeleteConfirm
        vi.fn(), // setTransactions
        vi.fn(), // setTotalSpending
        setTotalCount, // setTotalCount
        vi.fn()  // setDeleteOverlay
      )
    );

    await act(async () => {
      await result.current.deleteExpense();
    });

    expect(mockApi.delete).toHaveBeenCalledWith(
      expect.stringContaining("/expenses/personal/exp_1")
    );
    // setTotalCount is called with reducer (prev) => prev - 1
    expect(setTotalCount).toHaveBeenCalledWith(expect.any(Function));
  });

  it("adjusts setTotalSpending on successful delete", async () => {
    const setTotalSpending = vi.fn();
    const { result } = renderHook(() =>
      useDeleteExpense(
        mockApi,
        { _id: "exp_1", amount: 250 },
        vi.fn(), // setDeleteConfirm
        vi.fn(), // setTransactions
        setTotalSpending, // setTotalSpending
        vi.fn(), // setTotalCount
        vi.fn()  // setDeleteOverlay
      )
    );

    await act(async () => {
      await result.current.deleteExpense();
    });

    expect(mockApi.delete).toHaveBeenCalledWith(
      expect.stringContaining("/expenses/personal/exp_1")
    );
    // setTotalSpending is called with reducer (prev) => prev - deleteConfirm.amount
    expect(setTotalSpending).toHaveBeenCalledWith(expect.any(Function));
  });

  it("removes deleted expense from transactions via reducer", async () => {
    const setTransactions = vi.fn();
    const { result } = renderHook(() =>
      useDeleteExpense(
        mockApi,
        { _id: "exp_1", amount: 250 },
        vi.fn(), // setDeleteConfirm
        setTransactions, // setTransactions
        vi.fn(), // setTotalSpending
        vi.fn(), // setTotalCount
        vi.fn() // setDeleteOverlay
      )
    );

    await act(async () => {
      await result.current.deleteExpense();
    });

    // Invoke the reducer the controller passed to setTransactions
    const reducer = setTransactions.mock.calls[0][0];
    const next = reducer([
      { _id: "exp_1", amount: 250 },
      { _id: "exp_2", amount: 100 },
    ]);
    expect(next).toEqual([{ _id: "exp_2", amount: 100 }]);
  });

  it("handles error when API call fails", async () => {
    mockApi.delete.mockRejectedValueOnce(new Error("Network error"));

    const { result } = renderDeleteExpenseHook({ _id: "exp_1", amount: 250 });

    await act(async () => {
      await result.current.deleteExpense();
    });

    expect(mockApi.delete).toHaveBeenCalled();
  });
});