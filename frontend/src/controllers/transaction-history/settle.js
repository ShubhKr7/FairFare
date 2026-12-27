import { useCallback } from "react";
import { toast } from "react-hot-toast";
import { guardOfflineAction } from "../../utils/offlineGuard";

const API_BASE = import.meta.env.VITE_API_BASE_URL;

/**
 * Settle-up confirmation and handler controller.
 *
 * useConfirmSettle(setShowConfirm)
 *   - confirmSettle(): opens the settle-up confirmation modal.
 *
 * useHandleSettleBalance(api, storedUser, friendName, userId, netBalance,
 *                        appendTransaction, setLoading, setNetBalance,
 *                        setSuccessOverlay)
 *   - handleSettleBalance(): zeroes the balance via a paid/received action
 *     (whichever direction settles it), syncs net balance + expense from
 *     the response, and shows the settled success overlay.
 *
 * useHandleConfirmYes(setShowConfirm, handleSettleBalance)
 *   - handleConfirmYes(): closes the modal and runs the settlement.
 *
 * useHandleConfirmNo(setShowConfirm)
 *   - handleConfirmNo(): closes the modal.
 */

export const useConfirmSettle = (setShowConfirm) => {
  const confirmSettle = useCallback(() => {
    // Settlements need the network — blocked in offline mode.
    if (!guardOfflineAction()) return;
    setShowConfirm(true);
  }, [setShowConfirm]);

  return { confirmSettle };
};

export const useHandleSettleBalance = (
  api,
  storedUser,
  friendName,
  userId,
  netBalance,
  appendTransaction,
  setLoading,
  setNetBalance,
  setSuccessOverlay
) => {
  const handleSettleBalance = useCallback(async () => {
    const currentBalance = netBalance;
    if (currentBalance === 0) {
      toast.error("No balance to settle.");
      return;
    }
    const settledAmount = Math.abs(currentBalance);
    setLoading(true);
    try {
      let res;
      if (currentBalance > 0) {
        res = await api.post(`${API_BASE}/user/update-friend-balance`, {
          userEmail: storedUser?.email,
          friendEmail: friendName?.email,
          amount: currentBalance,
          action: "received",
          note: "Cleared Everything",
          friendFcmToken: friendName?.fcmToken,
        });
      } else {
        res = await api.post(`${API_BASE}/user/update-friend-balance`, {
          userEmail: storedUser?.email,
          friendEmail: friendName?.email,
          amount: Math.abs(currentBalance),
          action: "paid",
          note: "Cleared Everything",
          friendFcmToken: friendName?.fcmToken,
        });
      }
      if (res.data.balances) {
        setNetBalance(res.data.balances[userId?.toString()]);
      }
      appendTransaction(res.data.expense);
      setNetBalance(0);
      setSuccessOverlay({ type: "settled", amount: settledAmount });
      setTimeout(() => setSuccessOverlay(null), 3000);
    } catch (error) {
      toast.error("Please refresh the page first!");
    } finally {
      setLoading(false);
    }
  }, [
    api,
    storedUser,
    friendName,
    userId,
    netBalance,
    appendTransaction,
    setLoading,
    setNetBalance,
    setSuccessOverlay,
  ]);

  return { handleSettleBalance };
};

export const useHandleConfirmYes = (setShowConfirm, handleSettleBalance) => {
  const handleConfirmYes = useCallback(() => {
    setShowConfirm(false);
    handleSettleBalance();
  }, [setShowConfirm, handleSettleBalance]);

  return { handleConfirmYes };
};

export const useHandleConfirmNo = (setShowConfirm) => {
  const handleConfirmNo = useCallback(() => {
    setShowConfirm(false);
  }, [setShowConfirm]);

  return { handleConfirmNo };
};
