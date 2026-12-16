import { AnimatePresence } from "framer-motion";
import { motion } from "framer-motion";

/**
 * Settle confirmation modal component
 */
export const SettleModal = ({ showConfirm, setShowConfirm, handleConfirmYes, netBalance, friendName, loading }) => {
  if (!showConfirm) return null;

  return (
    <AnimatePresence>
      <motion.div
        className="absolute inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
        onClick={() => setShowConfirm(false)}
      >
        <motion.div
          className="w-full max-w-sm bg-zinc-900 border border-white/10 rounded-2xl p-6 shadow-2xl overflow-hidden relative"
          initial={{ opacity: 0, scale: 0.85, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9, y: 10 }}
          transition={{ type: "spring", stiffness: 300, damping: 24 }}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Decorative gradient orb */}
          <div className="absolute -top-10 -right-10 w-32 h-32 bg-gradient-to-br from-indigo-600/20 to-violet-600/20 rounded-full blur-2xl pointer-events-none" />

          <h3 className="text-lg font-bold text-white mb-1 flex items-center gap-2">
            <span className="text-xl">⚖️</span> Execute Settlement?
          </h3>
          <p className="text-sm text-zinc-400 mb-4">
            This will zero out all pending balances with{" "}
            <strong className="text-white">{friendName.username}</strong>.
          </p>

          {/* Balance preview card */}
          <motion.div
            className="bg-zinc-800/60 border border-white/5 rounded-xl p-4 mb-5"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15, duration: 0.3 }}
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-[10px] uppercase tracking-wider text-zinc-500 font-bold">Current Balance</span>
              <span className={`text-lg font-mono font-bold ${netBalance >= 0 ? "text-emerald-400" : "text-rose-400"}`}>
                {netBalance >= 0 ? "+" : "-"}₹{Math.abs(netBalance).toFixed(2)}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <div className="flex-1 h-px bg-zinc-700" />
              <motion.svg
                className="w-4 h-4 text-indigo-400"
                viewBox="0 0 24 24"
                fill="none"
                initial={{ rotate: 0 }}
                animate={{ rotate: 360 }}
                transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
              >
                <path d="M12 2v4m0 12v4M4.93 4.93l2.83 2.83m8.48 8.48l2.83 2.83M2 12h4m12 0h4M4.93 19.07l2.83-2.83m8.48-8.48l2.83-2.83" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" />
              </motion.svg>
              <div className="flex-1 h-px bg-zinc-700" />
            </div>
            <div className="flex items-center justify-between mt-3">
              <span className="text-[10px] uppercase tracking-wider text-zinc-500 font-bold">After Settlement</span>
              <span className="text-lg font-mono font-bold text-emerald-400">₹0.00</span>
            </div>
          </motion.div>

          <div className="flex gap-3">
            <button
              onClick={() => setShowConfirm(false)}
              className="flex-1 py-2.5 rounded-lg border border-zinc-700 text-zinc-300 font-medium hover:bg-zinc-800 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleConfirmYes}
              disabled={loading}
              className="flex-1 py-2.5 rounded-lg bg-emerald-600 text-white font-medium hover:bg-emerald-500 shadow-lg shadow-emerald-900/20 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Settle All
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};