import { useCallback, useState } from "react";
import toast from "react-hot-toast";
import Cookies from "js-cookie";
import { guardOfflineAction } from "../../utils/offlineGuard";
import { updatePersonalExpensesCache } from "../../utils/dashboardCache";

const API_BASE = import.meta.env.VITE_API_BASE_URL;

/**
 * Edit-expense controllers for the PersonalExpense page.
 *
 * useOpenEdit(setEditExpense, setEditForm)
 *   - openEdit(expense): populates the edit form (label, amount, date,
 *     time) and opens the edit modal for the given expense.
 *
 * useSaveEditExpense(api, editExpense, editForm, setTransactions,
 *                    setTotalSpending, setSuccessOverlay, setDeleteOverlay,
 *                    setEditExpense)
 *   - saveEditExpense(): PUTs the updated expense, patches the list in
 *     place, adjusts the total, and flashes the success overlay.
 */

export const useOpenEdit = (setEditExpense, setEditForm) => {
  const [editForm, setEditFormState] = useState({});
  const openEdit = useCallback(
    (event, expense) => {
      // Edit is a write path — blocked in offline mode
      if (!guardOfflineAction(event)) return;
      const d = new Date(expense.date);
      setEditExpense(expense);
      setEditForm({
        description: expense.title || expense.description || "",
        amount: expense.amount.toString(),
        date: d.toLocaleDateString("en-CA"),
        time: d.toLocaleTimeString("en-GB", {
          hour: "2-digit",
          minute: "2-digit",
        }),
      });
      setEditFormState({
        description: expense.title || expense.description || "",
        amount: expense.amount.toString(),
        date: d.toLocaleDateString("en-CA"),
        time: d.toLocaleTimeString("en-GB", {
          hour: "2-digit",
          minute: "2-digit",
        }),
      });
    },
    [setEditExpense, setEditForm, setEditFormState]
  );

  return { openEdit, editForm };
};

export const useSaveEditExpense = (
  api,
  editExpense,
  editForm,
  setTransactions,
  setTotalSpending,
  setSuccessOverlay,
  setDeleteOverlay,
  setEditExpense
) => {
  const saveEditExpense = useCallback(async () => {
    if (!editExpense) return;
    if (
      !editForm.description.trim() ||
      !editForm.amount ||
      parseFloat(editForm.amount) <= 0
    ) {
      toast.error("Please fill description and a valid amount");
      return;
    }
    try {
      const combinedDate = new Date(`${editForm.date}T${editForm.time}`);
      const { data } = await api.put(
        `${API_BASE}/expenses/personal/${editExpense._id}`,
        {
          description: editForm.description,
          amount: parseFloat(editForm.amount),
          date: combinedDate,
        }
      );
      setTransactions((prev) =>
        prev.map((e) => (e._id === data._id ? data : e))
      );
      // Recalculate total spending
      const amountDiff = data.amount - editExpense.amount;
      setTotalSpending((prev) => prev + amountDiff);
      const userId = Cookies.get("id");
      await updatePersonalExpensesCache(userId, (cached) => ({
        ...cached,
        transactions: cached.transactions
          .map((expense) => (expense._id === data._id ? data : expense))
          .sort((a, b) => new Date(a.date) - new Date(b.date))
          .slice(-20),
        totalSpending: cached.totalSpending + amountDiff,
      }));

      setSuccessOverlay({
        amount: data.amount,
        description: data.title || data.description || "Expense updated",
        isEdit: true,
      });
      setTimeout(() => setSuccessOverlay(null), 2200);
    } catch (error) {
      console.error("Error updating expense:", error);
      setDeleteOverlay({
        status: "error",
        message: "Failed to update entry",
      });
    } finally {
      setEditExpense(null);
    }
  }, [
    api,
    editExpense,
    editForm,
    setTransactions,
    setTotalSpending,
    setSuccessOverlay,
    setDeleteOverlay,
    setEditExpense,
  ]);

  return { saveEditExpense, setDeleteOverlay };
};
