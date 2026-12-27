// @vitest-environment jsdom

import { describe, it, expect, vi, beforeEach } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { useDeleteExpense, useConfirmDelete } from "../../../../src/controllers/personal-expense/deleteExpense";
import { guardOfflineAction } from "../../../../src/utils/offlineGuard";
import { updatePersonalExpensesCache } from "../../../../src/utils/dashboardCache";

vi.mock("react-hot-toast", () => {
  const toast = {
    error: vi.fn(),
    success: vi.fn(),
    warning: vi.fn(),
    info: vi.fn(),
  };
  return { __esModule: true, default: toast, toast };
});

vi.mock("../../../../src/utils/offlineGuard", () => ({
  guardOfflineAction: vi.fn().mockReturnValue(true),
}));

vi.mock("../../../../src/utils/dashboardCache", () => ({
  updatePersonalExpensesCache: vi.fn().mockResolvedValue(true),
}));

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
      result.current.confirmDelete(undefined, { _id: "exp_1" });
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
    const reducer = setTotalCount.mock.calls[0][0];
    expect(reducer(10)).toBe(9);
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
    const reducer = setTotalSpending.mock.calls[0][0];
    expect(reducer(1000)).toBe(750);
  });

  it("sets success overlay and clears it after timeout", async () => {
    vi.useFakeTimers();
    const setDeleteOverlay = vi.fn();
    const { result } = renderHook(() =>
      useDeleteExpense(
        mockApi,
        { _id: "exp_1", amount: 250 },
        vi.fn(), // setDeleteConfirm
        vi.fn(), // setTransactions
        vi.fn(), // setTotalSpending
        vi.fn(), // setTotalCount
        setDeleteOverlay
      )
    );

    await act(async () => {
      await result.current.deleteExpense();
    });

    expect(setDeleteOverlay).toHaveBeenCalledWith({ status: "success" });

    act(() => {
      vi.runAllTimers();
    });

    expect(setDeleteOverlay).toHaveBeenCalledWith(null);
    vi.useRealTimers();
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

  it("handles default error message when error.response is missing", async () => {
    mockApi.delete.mockRejectedValueOnce(new Error("Generic Error"));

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
      message: "Purge Failed",
    });
  });

  it("handles console error on delete failure", async () => {
    mockApi.delete.mockRejectedValueOnce(new Error("Generic Error"));
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    const { result } = renderHook(() =>
      useDeleteExpense(
        mockApi,
        { _id: "exp_1", amount: 250 },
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

    expect(consoleSpy).toHaveBeenCalledWith("Error deleting expense:", expect.any(Error));
    consoleSpy.mockRestore();
  });

  it("blocks confirmDelete in offline mode", () => {
    vi.mocked(guardOfflineAction).mockReturnValueOnce(false);
    const setDeleteConfirm = vi.fn();
    const { result } = renderHook(() => useConfirmDelete(setDeleteConfirm));

    act(() => {
      result.current.confirmDelete(undefined, { _id: "exp_1" });
    });

    expect(setDeleteConfirm).not.toHaveBeenCalled();
  });

  it("updates personal expenses cache on delete success", async () => {
    mockApi.delete.mockResolvedValueOnce(undefined);
    const deletedExpense = { _id: "exp_1", amount: 250 };

    const { result } = renderDeleteExpenseHook(deletedExpense);

    await act(async () => {
      await result.current.deleteExpense();
    });

    expect(updatePersonalExpensesCache).toHaveBeenCalled();
    const cacheUpdater = vi.mocked(updatePersonalExpensesCache).mock.calls[0][1];
    const initialCache = {
      transactions: [
        { _id: "exp_1", amount: 250 },
        { _id: "exp_2", amount: 100 },
      ],
      totalSpending: 350,
      totalCount: 2,
    };

    const nextCache = cacheUpdater(initialCache);
    expect(nextCache.transactions).toHaveLength(1);
    expect(nextCache.transactions[0]._id).toBe("exp_2");
    expect(nextCache.totalSpending).toBe(100);
    expect(nextCache.totalCount).toBe(1);
  });
});