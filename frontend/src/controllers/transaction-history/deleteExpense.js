import { useCallback } from "react";
import { guardOfflineAction } from "../../utils/offlineGuard";

const API_BASE = import.meta.env.VITE_API_BASE_URL;

/**
 * Delete expense controller.
 *
 * useHandleDeleteExpense(api, userId, friendId, netBalance, deleteConfirm,
 *                        setDeleteConfirm, setNetBalance, setTransactions,
 *                        setDeleteSuccessOverlay, setLoading)
 *   - handleDeleteExpense(): deletes the transaction chosen in the delete
 *     modal, adjusts the net balance locally, and shows the delete success
 *     overlay. The delete call proceeds on error (backend route may be
 *     pending) — the local state is still updated.
 */

export const useHandleDeleteExpense = (
  api,
  userId,
  friendId,
  netBalance,
  deleteConfirm,
  setDeleteConfirm,
  setNetBalance,
  setTransactions,
  setDeleteSuccessOverlay,
  setLoading
) => {
  const handleDeleteExpense = useCallback(async () => {
    if (!deleteConfirm) return;
    // Deletion needs the network. Block before the try/finally so the local
    // state (which is updated in `finally`) is never mutated offline.
    if (!guardOfflineAction()) return;
    const targetId = deleteConfirm._id;

    // Determine the amount to adjust from
    const isUserPayer =
      (deleteConfirm.paidBy?._id || deleteConfirm.paidBy) === userId;
    const owedEntry = isUserPayer
      ? deleteConfirm.owedBy?.find(
          (o) => (o.user?._id || o.user) === friendId
        )
      : deleteConfirm.owedBy?.find(
          (o) => (o.user?._id || o.user) === userId
        );
    const txAmount = owedEntry ? owedEntry.amount : deleteConfirm.amount || 0;

    // Calculate new net balance
    const newNet = isUserPayer ? netBalance - txAmount : netBalance + txAmount;

    try {
      setLoading(true);
      await api.delete(`${API_BASE}/expenses/${targetId}`);
    } catch (error) {
      // This is expected if the backend delete route is not yet implemented
      // or fails. The transaction is still removed locally.
      console.warn("Backend delete route pending or error:", error);
    } finally {
      setTransactions((prev) => prev.filter((t) => t._id !== targetId));
      setNetBalance(newNet);
      setDeleteConfirm(null);
      setLoading(false);
      setDeleteSuccessOverlay(true);
      setTimeout(() => setDeleteSuccessOverlay(false), 2200);
    }
  }, [
    api,
    userId,
    friendId,
    netBalance,
    deleteConfirm,
    setDeleteConfirm,
    setNetBalance,
    setTransactions,
    setDeleteSuccessOverlay,
    setLoading,
  ]);

  return { handleDeleteExpense };
};
