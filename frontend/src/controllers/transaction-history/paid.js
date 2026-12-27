import { useCallback } from "react";
import { toast } from "react-hot-toast";
import { guardOfflineAction } from "../../utils/offlineGuard";

const API_BASE = import.meta.env.VITE_API_BASE_URL;

/**
 * Paid confirmation and handler controller.
 *
 * useAppendTransaction(setTransactions)
 *   - appendTransaction(expense): appends a new expense, deduping by _id.
 *
 * useConfirmPaid(amount, text, setShowPaidConfirm)
 *   - confirmPaid(): validates the form (toasts on failure) and opens the
 *     paid confirmation modal.
 *
 * useHandlePaid(api, storedUser, friendName, userId, amount, text,
 *               appendTransaction, setShowPaidConfirm, setLoading,
 *               setNetBalance, setSuccessOverlay, setAmount, setText)
 *   - handlePaid(): posts the balance update, syncs net balance + expense
 *     from the response, shows the success overlay, and clears the form.
 */

export const useAppendTransaction = (setTransactions) => {
  const appendTransaction = useCallback(
    (expense) => {
      if (!expense) return;
      setTransactions((prev) => {
        // Prevent duplicate expense if already in array
        if (prev.some((t) => t._id === expense._id)) {
          return prev;
        }
        return [...prev, expense];
      });
    },
    [setTransactions]
  );

  return { appendTransaction };
};

export const useConfirmPaid = (amount, text, setShowPaidConfirm) => {
  const confirmPaid = useCallback(() => {
    // Balance writes need the network — blocked in offline mode.
    if (!guardOfflineAction()) return;
    if (amount === "" || amount === 0) {
      toast.error("Please enter a valid amount to pay.");
      return;
    }
    if (text.trim() === "") {
      toast.error("Please enter a valid note.");
      return;
    }
    const paidAmount = Math.abs(amount);
    if (paidAmount > 500000) {
      toast.error("Amount cannot be more than 5,00,000");
      return;
    }
    setShowPaidConfirm(true);
  }, [amount, text, setShowPaidConfirm]);

  return { confirmPaid };
};

export const useHandlePaid = (
  api,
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
) => {
  const handlePaid = useCallback(async () => {
    setShowPaidConfirm(false);
    const paidAmount = Math.abs(amount);
    setLoading(true);
    try {
      const res = await api.post(`${API_BASE}/user/update-friend-balance`, {
        userEmail: storedUser?.email,
        friendEmail: friendName?.email,
        amount: paidAmount,
        action: "paid",
        note: text,
        friendFcmToken: friendName?.fcmToken,
      });
      // Use response data directly: update balance and append expense
      if (res.data.balances) {
        setNetBalance(res.data.balances[userId?.toString()]);
      }
      appendTransaction(res.data.expense);
      setSuccessOverlay({ type: "paid", amount: paidAmount });
      setTimeout(() => setSuccessOverlay(null), 2000);
      setAmount("");
      setText("");
    } catch (error) {
      toast.error("Error updating friend balance (paid)");
      console.error("Error updating friend balance (paid):", error);
    } finally {
      setLoading(false);
    }
  }, [
    api,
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
    setText,
  ]);

  return { handlePaid };
};
