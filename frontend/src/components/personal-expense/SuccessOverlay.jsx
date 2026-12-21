import { motion, AnimatePresence } from "framer-motion";

/**
 * Success celebration overlay (emerald-themed).
 * Shown after adding an expense or after a successful edit.
 * Click anywhere to dismiss.
 *
 * Props: { successOverlay, setSuccessOverlay }
 */
export const SuccessOverlay = ({ successOverlay, setSuccessOverlay }) => {
  if (!successOverlay) return null;

  return (
    <AnimatePresence>
      {successOverlay && (
        <motion.div
          className="fixed inset-0 z-[200] flex flex-col items-center justify-center bg-zinc-950/90 backdrop-blur-md"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          onClick={() => setSuccessOverlay(null)}
        >
          <motion.div
            className="absolute w-44 h-44 rounded-full blur-3xl bg-emerald-500/20"
            initial={{ scale: 0 }}
            animate={{ scale: 2.5, opacity: 0 }}
            transition={{ duration: 1.2, ease: "easeOut" }}
          />
          {[...Array(8)].map((_, i) => (
            <motion.div
              key={i}
              className="absolute w-2 h-2 rounded-full bg-emerald-400"
              initial={{ scale: 0, x: 0, y: 0, opacity: 1 }}
              animate={{
                scale: [0, 1, 0.5],
                x: Math.cos((i * Math.PI * 2) / 8) * 80,
                y: Math.sin((i * Math.PI * 2) / 8) * 80,
                opacity: [1, 1, 0],
              }}
              transition={{ duration: 0.8, delay: 0.2, ease: "easeOut" }}
            />
          ))}
          <motion.div
            className="relative w-24 h-24 rounded-full border-2 border-emerald-500 flex items-center justify-center mb-5"
            initial={{ scale: 0, rotate: -60 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{
              type: "spring",
              stiffness: 200,
              damping: 14,
              delay: 0.1,
            }}
          >
            <motion.div
              className="absolute inset-0 rounded-full bg-emerald-600/20"
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.3, duration: 0.3 }}
            />
            <svg
              className="w-12 h-12 text-emerald-400 z-10"
              viewBox="0 0 24 24"
              fill="none"
            >
              <motion.path
                d="M5 13l4 4L19 7"
                stroke="currentColor"
                strokeWidth={2.5}
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ delay: 0.4, duration: 0.5, ease: "easeOut" }}
              />
            </svg>
          </motion.div>
          <motion.p
            className="text-2xl font-bold text-white mb-1"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5, duration: 0.35 }}
          >
            {successOverlay.isEdit ? "Updated! ✨" : "Recorded! 💸"}
          </motion.p>
          <motion.p
            className="text-sm text-zinc-400 mb-4"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6, duration: 0.3 }}
          >
            {successOverlay.isEdit
              ? "Changes synchronized to ledger"
              : "Transaction added to your records"}
          </motion.p>
          <motion.div
            className="flex flex-col items-center bg-zinc-900/60 border border-white/10 rounded-2xl px-8 py-5 backdrop-blur-sm"
            initial={{ opacity: 0, y: 15, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{
              delay: 0.65,
              type: "spring",
              stiffness: 200,
              damping: 20,
            }}
          >
            <span className="text-[10px] uppercase tracking-[0.2em] text-zinc-500 mb-2">
              {successOverlay.isEdit ? "Revised Amount" : "Amount Recorded"}
            </span>
            <span className="text-3xl font-mono font-bold text-emerald-400">
              ₹{successOverlay.amount.toFixed(2)}
            </span>
            {successOverlay.description && (
              <span className="text-xs text-zinc-400 mt-2 truncate max-w-[200px] font-medium">
                {successOverlay.description}
              </span>
            )}
          </motion.div>
          <motion.p
            className="text-xs text-zinc-600 mt-5"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.0 }}
          >
            Tap anywhere to dismiss
          </motion.p>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default SuccessOverlay;
