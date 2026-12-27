import { useCallback } from "react";
import { toast } from "react-hot-toast";
import { guardOfflineAction } from "../../utils/offlineGuard";

const API_BASE = import.meta.env.VITE_API_BASE_URL;

/**
 * Payment reminder controller.
 *
 * useConfirmSendReminder(netBalance, setShowReminderConfirm)
 *   - confirmSendReminder(): validates that there is a collectable balance
 *     (toasts on failure) and opens the reminder confirmation modal.
 *
 * useHandleSendReminder(api, userId, friendId, setShowReminderConfirm,
 *                       setLoading)
 *   - handleSendReminder(): posts the notification and toasts the result.
 */

export const useConfirmSendReminder = (netBalance, setShowReminderConfirm) => {
  const confirmSendReminder = useCallback(() => {
    // Reminders need the network — blocked in offline mode.
    if (!guardOfflineAction()) return;
    const currentBalance = netBalance;
    if (currentBalance === 0) {
      toast.error("No balance to remind.");
      return;
    }
    if (currentBalance < 0) {
      toast.error("You owe money. Cannot send reminder.");
      return;
    }
    setShowReminderConfirm(true);
  }, [netBalance, setShowReminderConfirm]);

  return { confirmSendReminder };
};

export const useHandleSendReminder = (
  api,
  userId,
  friendId,
  setShowReminderConfirm,
  setLoading
) => {
  const handleSendReminder = useCallback(async () => {
    setShowReminderConfirm(false);
    setLoading(true);
    try {
      await api.post(`${API_BASE}/user/notify`, {
        userId: userId,
        friendId: friendId,
      });
      toast.success("Payment reminder sent!");
    } catch (error) {
      toast.error("Notification not enabled by this friend");
      console.error("Error sending payment reminder:", error);
    } finally {
      setLoading(false);
    }
  }, [api, userId, friendId, setShowReminderConfirm, setLoading]);

  return { handleSendReminder };
};
