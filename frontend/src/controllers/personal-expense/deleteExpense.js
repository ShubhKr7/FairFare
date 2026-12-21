import { useCallback } from "react";

const API_BASE = import.meta.env.VITE_API_BASE_URL;

/**
 * Delete-expense controllers for the PersonalExpense page.
 *
 * useConfirmDelete(setDeleteConfirm)
 *   - confirmDelete(expense): opens the delete-confirmation modal for
 *     the given expense.
 *
 * useDeleteExpense(api, deleteConfirm, setDeleteConfirm, setTransactions,
 *                  setTotalSpending, setTotalCount, setDeleteOverlay)
 *   - deleteExpense(): PURGE request; on success removes the expense from
 *     the list, adjusts the totals, and flashes the success overlay.
 */

export const useConfirmDelete = (setDeleteConfirm) => {
  const confirmDelete = useCallback(
    (expense) => {
      setDeleteConfirm(expense);
    },
    [setDeleteConfirm]
  );

  return { confirmDelete };
};

export const useDeleteExpense = (
  api,
  deleteConfirm,
  setDeleteConfirm,
  setTransactions,
  setTotalSpending,
  setTotalCount,
  setDeleteOverlay
) => {
  const deleteExpense = useCallback(async () => {
    if (!deleteConfirm) return;
    try {
      await api.delete(`${API_BASE}/expenses/personal/${deleteConfirm._id}`);
      setTransactions((prev) =>
        prev.filter((e) => e._id !== deleteConfirm._id)
      );
      setTotalSpending((prev) => prev - deleteConfirm.amount);
      setTotalCount((prev) => prev - 1);
      setDeleteOverlay({ status: "success" });
      setTimeout(() => setDeleteOverlay(null), 2000);
    } catch (error) {
      console.error("Error deleting expense:", error);
      setDeleteOverlay({
        status: "error",
        message: error.response?.data?.message || "Purge Failed",
      });
    } finally {
      setDeleteConfirm(null);
    }
  }, [
    api,
    deleteConfirm,
    setDeleteConfirm,
    setTransactions,
    setTotalSpending,
    setTotalCount,
    setDeleteOverlay,
  ]);

  return { deleteExpense };
};
