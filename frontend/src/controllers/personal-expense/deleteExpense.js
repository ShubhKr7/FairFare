import { useCallback } from "react";
import Cookies from "js-cookie";
import { guardOfflineAction } from "../../utils/offlineGuard";
import { updatePersonalExpensesCache } from "../../utils/dashboardCache";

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
    (event, expense) => {
      // Delete is a write path — blocked in offline mode
      if (!guardOfflineAction(event)) return;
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
      const userId = Cookies.get("id");
      await updatePersonalExpensesCache(userId, (cached) => ({
        ...cached,
        transactions: cached.transactions.filter(
          (expense) => expense._id !== deleteConfirm._id
        ),
        totalSpending: cached.totalSpending - deleteConfirm.amount,
        totalCount: Math.max(0, cached.totalCount - 1),
      }));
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
