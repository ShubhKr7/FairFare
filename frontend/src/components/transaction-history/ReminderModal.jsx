import { AnimatePresence } from "framer-motion";
import { motion } from "framer-motion";

export const ReminderModal = ({ showReminderConfirm, netBalance, friendName, handleSendReminder, loading, setShowReminderConfirm }) => {
  if (!showReminderConfirm) return null;

  const handleSend = async () => {
    // Only call the controller's logic, which already handles setLoading
    await handleSendReminder();
  };

  return (
    <AnimatePresence>
      <motion.div
        className="absolute inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
        onClick={() => setShowReminderConfirm(false)}
      >
        <motion.div
          className="w-full max-w-sm bg-zinc-900 border border-white/10 rounded-2xl p-6 shadow-2xl"
          initial={{ opacity: 0, scale: 0.85, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9, y: 10 }}
          transition={{ type: "spring", stiffness: 300, damping: 24 }}
          onClick={(e) => e.stopPropagation()}
        >
          <h3 className="text-lg font-bold text-white mb-2">
            Send Payment Reminder?
          </h3>
          <p className="text-sm text-zinc-400 mb-4">
            Do you want to send a reminder to{" "}
            <strong className="text-white">{friendName?.username || "Friend"}</strong> to settle the balance between you?
          </p>
          <p className="text-xs text-zinc-500 bg-zinc-800/50 border border-white/5 rounded-lg p-3 mb-6">
            <strong className="text-zinc-300">Current Balance:</strong> <span className="text-emerald-400">+₹{Math.abs(netBalance).toFixed(2)}</span><br />
            <strong className="text-zinc-300 mt-2 block">Effect:</strong> This will send a push notification to {friendName?.username || "Friend"} reminding them about the pending balance.
          </p>
          <div className="flex gap-3">
            <button
              onClick={() => setShowReminderConfirm(false)}
              className="flex-1 py-2.5 rounded-lg border border-zinc-700 text-zinc-300 font-medium hover:bg-zinc-800 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleSend}
              disabled={loading}
              className="flex-1 py-2.5 rounded-lg bg-yellow-600 text-white font-medium hover:bg-yellow-500 shadow-lg shadow-yellow-900/20 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Send Reminder
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};