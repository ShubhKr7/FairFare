import { useCallback } from "react";
import toast from "react-hot-toast";
import Cookies from "js-cookie";
import { guardOfflineAction } from "../../utils/offlineGuard";
import { updatePersonalExpensesCache } from "../../utils/dashboardCache";

const API_BASE = import.meta.env.VITE_API_BASE_URL;

/**
 * Add-expense controller for the PersonalExpense page.
 *
 * useAddExpense(api, amount, text, setSuccessOverlay, setAmount, setText,
 *               setTransactions, setTotalSpending, setTotalCount,
 *               setLoading, scrollToBottom)
 *   - handleAddExpense(): validates the form, POSTs a new personal expense,
 *     updates the ledger totals and list locally, and flashes the success
 *     overlay.
 */

export const useAddExpense = (
  api,
  amount,
  text,
  setSuccessOverlay,
  setAmount,
  setText,
  setTransactions,
  setTotalSpending,
  setTotalCount,
  setLoading,
  scrollToBottom
) => {
  const handleAddExpense = useCallback(
    async (event) => {
      // Offline mode is read-only: block writes with the standard toast
      if (!guardOfflineAction(event)) return;
      if (amount === "" || amount === 0) {
        toast.error("Please enter a valid amount.");
        return;
      }
      if (text === "" || text.trim() === "") {
        toast.error("Please enter a description.");
        return;
      }
      const paidAmount = Math.abs(amount);
      if (paidAmount > 500000) {
        toast.error("Amount cannot be more than 5,00,000");
        return;
      }

      try {
        setLoading(true);
        const response = await api.post(`${API_BASE}/expenses/personal`, {
          description: text,
          amount: paidAmount,
          date: new Date(),
        });

        setSuccessOverlay({ amount: paidAmount, description: text });
        toast.success("Expense added successfully");
        setTimeout(() => setSuccessOverlay(null), 2200);
        setAmount("");
        setText("");

        // Append the new expense at the bottom
        setTransactions((prev) => [...prev, response.data]);
        setTotalSpending((prev) => prev + paidAmount);
        setTotalCount((prev) => prev + 1);

        const userId = Cookies.get("id");
        await updatePersonalExpensesCache(userId, (cached) => ({
          ...cached,
          transactions: [...cached.transactions, response.data]
            .sort((a, b) => new Date(a.date) - new Date(b.date))
            .slice(-20),
          totalSpending: cached.totalSpending + paidAmount,
          totalCount: cached.totalCount + 1,
        }));

        // Scroll to bottom after a small delay
        setTimeout(() => scrollToBottom(), 300);
      } catch (error) {
        toast.error("Error adding expense");
        console.error("Error adding expense:", error);
      } finally {
        setLoading(false);
      }
    },
    [
      api,
      amount,
      text,
      setSuccessOverlay,
      setAmount,
      setText,
      setTransactions,
      setTotalSpending,
      setTotalCount,
      setLoading,
      scrollToBottom,
    ]
  );

  return { handleAddExpense };
};
