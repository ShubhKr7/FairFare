import { motion, AnimatePresence } from "framer-motion";

/**
 * The "Update Committed" celebration overlay shown after a successful save.
 *
 * Props: { successOverlay, form }
 */
export const SuccessOverlay = ({ successOverlay, form }) => {
  return (
    <AnimatePresence>
      {successOverlay && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-black/90 backdrop-blur-xl"
        >
          {/* Confetti-like particles */}
          {[...Array(20)].map((_, i) => (
            <motion.div
              key={i}
              className="absolute w-2 h-2 rounded-full"
              initial={{
                x: 0,
                y: 0,
                scale: 0,
                backgroundColor: ["#10b981", "#3b82f6", "#f59e0b", "#ef4444"][
                  i % 4
                ],
              }}
              animate={{
                x: (Math.random() - 0.5) * 600,
                y: (Math.random() - 0.5) * 600,
                scale: [0, 1.5, 0],
                rotate: Math.random() * 360,
              }}
              transition={{
                duration: 2,
                ease: "easeOut",
                repeat: Infinity,
                repeatDelay: 0.2,
              }}
            />
          ))}

          {/* Checkmark Circle */}
          <motion.div
            className="relative w-24 h-24 rounded-full border-2 border-emerald-500 flex items-center justify-center mb-6 z-10"
            initial={{ scale: 0, rotate: -60 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: "spring", stiffness: 200, damping: 14, delay: 0.1 }}
          >
            <motion.div
              className="absolute inset-0 rounded-full bg-emerald-600/20"
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.3, duration: 0.3 }}
            />
            <svg className="w-12 h-12 text-emerald-400 z-10" viewBox="0 0 24 24" fill="none">
              <motion.path
                d="M5 13l4 4L19 7"
                stroke="currentColor"
                strokeWidth={3}
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ delay: 0.4, duration: 0.4, ease: "easeOut" }}
              />
            </svg>
          </motion.div>

          <motion.h3
            className="text-2xl font-bold text-white mb-2 z-10 uppercase tracking-tight"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
          >
            Update Committed ⚡
          </motion.h3>
          <motion.p
            className="text-zinc-500 text-[10px] font-mono tracking-widest uppercase mb-8 z-10"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.6 }}
          >
            Protocol encryption complete
          </motion.p>

          {/* Updated Amount Card */}
          <motion.div
            className="bg-zinc-900/80 border border-emerald-500/20 rounded-2xl px-8 py-5 text-center z-10 shadow-2xl backdrop-blur-md"
            initial={{ opacity: 0, y: 15, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ delay: 0.65, type: "spring", stiffness: 200 }}
          >
            <p className="text-[10px] text-zinc-500 uppercase tracking-[0.2em] font-black mb-1">
              New Total Recorded
            </p>
            <p className="text-4xl font-black text-emerald-400 font-mono">
              ₹{parseFloat(form.amount).toLocaleString()}
            </p>
            <p className="text-xs text-zinc-400 mt-2 truncate max-w-[200px] font-medium italic">
              "{form.description}"
            </p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default SuccessOverlay;
