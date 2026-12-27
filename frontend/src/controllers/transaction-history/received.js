import { useCallback } from "react";
import { toast } from "react-hot-toast";
import { guardOfflineAction } from "../../utils/offlineGuard";

const API_BASE = import.meta.env.VITE_API_BASE_URL;

/**
 * Received confirmation and handler controller.
 *
 * useConfirmReceived(amount, text, setShowReceivedConfirm)
 *   - confirmReceived(): validates the form (toasts on failure) and opens
 *     the received confirmation modal.
 *
 * useHandleReceived(api, storedUser, friendName, userId, amount, text,
 *                   appendTransaction, setShowReceivedConfirm, setLoading,
 *                   setNetBalance, setSuccessOverlay, setAmount, setText)
 *   - handleReceived(): posts the balance update, syncs net balance +
 *     expense from the response, shows the success overlay, and clears
 *     the form.
 */

export const useConfirmReceived = (amount, text, setShowReceivedConfirm) => {
  const confirmReceived = useCallback(() => {
    // Balance writes need the network — blocked in offline mode.
    if (!guardOfflineAction()) return;
    if (amount === "" || amount === 0) {
      toast.error("Please enter a valid amount to receive.");
      return;
    }

    if (text.trim() === "") {
      toast.error("Please enter a valid note.");
      return;
    }
    const receivedAmount = Math.abs(amount);
    if (receivedAmount > 500000) {
      toast.error("Amount cannot be more than 5,00,000");
      return;
    }
    setShowReceivedConfirm(true);
  }, [amount, text, setShowReceivedConfirm]);

  return { confirmReceived };
};

export const useHandleReceived = (
  api,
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
) => {
  const handleReceived = useCallback(async () => {
    setShowReceivedConfirm(false);
    const receivedAmount = Math.abs(amount);
    setLoading(true);
    try {
      const res = await api.post(
        `${API_BASE}/user/update-friend-balance`,
        {
          userEmail: storedUser?.email,
          friendEmail: friendName?.email,
          amount: receivedAmount,
          action: "received",
          note: text,
          friendFcmToken: friendName?.fcmToken,
        }
      );
      // Use response data directly: update balance and append expense
      if (res.data.balances) {
        setNetBalance(res.data.balances[userId?.toString()]);
      }
      appendTransaction(res.data.expense);
      setSuccessOverlay({ type: "received", amount: receivedAmount });
      setTimeout(() => setSuccessOverlay(null), 2000);
      setAmount("");
      setText("");
    } catch (error) {
      toast.error("Error updating friend balance (received)");
      console.error("Error updating friend balance (received):", error);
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
    setShowReceivedConfirm,
    setLoading,
    setNetBalance,
    setSuccessOverlay,
    setAmount,
    setText,
  ]);

  return { handleReceived };
};
