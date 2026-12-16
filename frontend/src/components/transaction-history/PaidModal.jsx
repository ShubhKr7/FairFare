import { AnimatePresence } from "framer-motion";
import { motion } from "framer-motion";

/**
 * Paid confirmation modal component
 */
export const PaidModal = ({ showPaidConfirm, setShowPaidConfirm, amount, text, friendName, loading, handlePaid }) => {
  if (!showPaidConfirm) return null;

  return (
    <AnimatePresence>
      <motion.div
        className="absolute inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
        onClick={() => setShowPaidConfirm(false)}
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
            Confirm Payment?
          </h3>
          <p className="text-sm text-zinc-400 mb-4">
            You are recording that <strong className="text-rose-400">you paid ₹{Math.abs(amount)}</strong> to{" "}
            <strong className="text-white">{friendName.username}</strong>.
            Or on behalf of <strong className="text-white">{friendName.username}</strong>.
          </p>
          <p className="text-xs text-zinc-500 bg-zinc-800/50 border border-white/5 rounded-lg p-3 mb-6">
            <strong className="text-zinc-300">Note:</strong> "{text}"<br />
            <strong className="text-zinc-300 mt-2 block">Effect:</strong> This will reduce your balance by ₹{Math.abs(amount)}. If they owed you money, they will owe less. If you already owe them, you'll owe more.
          </p>
          <div className="flex gap-3">
            <button
              onClick={() => setShowPaidConfirm(false)}
              className="flex-1 py-2.5 rounded-lg border border-zinc-700 text-zinc-300 font-medium hover:bg-zinc-800 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handlePaid}
              disabled={loading}
              className="flex-1 py-2.5 rounded-lg bg-rose-600 text-white font-medium hover:bg-rose-500 shadow-lg shadow-rose-900/20 transition-colors"
            >
              Confirm Payment
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};