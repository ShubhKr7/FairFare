import { AnimatePresence } from "framer-motion";
import { motion } from "framer-motion";

export const SuccessOverlay = ({ successOverlay, setSuccessOverlay, friendName }) => {
  if (!successOverlay) return null;

  const { type, amount } = successOverlay;
  const isReceived = type === "received";
  const isSettled = type === "settled";

  // Paid/Received overlay
  if (!isSettled) {
    return (
      <AnimatePresence>
        <motion.div
          className="fixed inset-0 z-[200] flex flex-col items-center justify-center bg-zinc-950/90 backdrop-blur-md"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          onClick={() => setSuccessOverlay(null)}
        >
          {/* Glow ring */}
          <motion.div
            className={`absolute w-44 h-44 rounded-full blur-3xl ${type === "paid" ? "bg-rose-500/20" : "bg-emerald-500/20"
              }`}
            initial={{ scale: 0 }}
            animate={{ scale: 2.5, opacity: 0 }}
            transition={{ duration: 1.2, ease: "easeOut" }}
          />

          {/* Particle burst */}
          {[...Array(8)].map((_, i) => (
            <motion.div
              key={i}
              className={`absolute w-2 h-2 rounded-full ${type === "paid" ? "bg-rose-400" : "bg-emerald-400"
                }`}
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

          {/* Checkmark circle */}
          <motion.div
            className={`relative w-24 h-24 rounded-full border-2 flex items-center justify-center mb-5 ${type === "paid"
                ? "border-rose-500"
                : "border-emerald-500"
              }`}
            initial={{ scale: 0, rotate: -60 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: "spring", stiffness: 200, damping: 24, delay: 0.05 }}
          >
            <motion.div
              className={`absolute inset-0 rounded-full ${type === "paid"
                  ? "bg-rose-600/20"
                  : "bg-emerald-600/20"
                }`}
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.25, duration: 0.3 }}
            />
            <svg
              className={`w-12 h-12 ${type === "paid" ? "text-rose-400" : "text-emerald-400"
                }`}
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
                transition={{ delay: 0.35, duration: 0.4, ease: "easeOut" }}
              />
            </svg>
          </motion.div>

          {/* Text */}
          <motion.p
            className="text-xl font-bold text-white mb-1"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5, duration: 0.3 }}
          >
            {type === "paid" ? "Payment Recorded!" : "Receipt Recorded!"}
          </motion.p>
          <motion.p
            className={`text-3xl font-mono font-bold tracking-tight ${type === "paid" ? "text-rose-400" : "text-emerald-400"
              }`}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6, duration: 0.3 }}
          >
            {type === "paid" ? "-" : "+"}₹{amount.toFixed(2)}
          </motion.p>
          <motion.p
            className="text-xs text-zinc-500 mt-3"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.8 }}
          >
            Tap anywhere to dismiss
          </motion.p>
        </motion.div>
      </AnimatePresence>
    );
  }

  // Settled overlay
  return (
    <AnimatePresence>
      <motion.div
        className="fixed inset-0 z-[200] flex flex-col items-center justify-center bg-zinc-950/90 backdrop-blur-xl"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.3 }}
        onClick={() => setSuccessOverlay(null)}
      >
        {/* Multiple expanding glow rings */}
        {[0, 0.3, 0.6].map((delay, i) => (
          <motion.div
            key={`glow-${i}`}
            className="absolute w-40 h-40 rounded-full bg-gradient-to-r from-indigo-500/15 to-violet-500/15 blur-3xl"
            initial={{ scale: 0, opacity: 0.6 }}
            animate={{ scale: 3 + i, opacity: 0 }}
            transition={{ duration: 1.5, delay, ease: "easeOut" }}
          />
        ))}

        {/* Confetti particles — 12 multicolored */}
        {[...Array(12)].map((_, i) => {
          const colors = ["bg-indigo-400", "bg-violet-400", "bg-cyan-400", "bg-amber-400", "bg-emerald-400", "bg-rose-400"];
          const angle = (i * Math.PI * 2) / 12;
          const radius = 90 + (i % 3) * 20;
          return (
            <motion.div
              key={`confetti-${i}`}
              className={`absolute rounded-full ${colors[i % colors.length]}`}
              style={{ width: i % 2 === 0 ? 8 : 6, height: i % 2 === 0 ? 8 : 6 }}
              initial={{ scale: 0, x: 0, y: 0, opacity: 1 }}
              animate={{
                scale: [0, 1.2, 0.6, 0],
                x: Math.cos(angle) * radius,
                y: Math.sin(angle) * radius,
                opacity: [1, 1, 0.8, 0],
              }}
              transition={{ duration: 1.1, delay: 0.15 + i * 0.04, ease: "easeOut" }}
            />
          );
        })}

        {/* Falling mini sparkle dots */}
        {[...Array(6)].map((_, i) => (
          <motion.div
            key={`sparkle-${i}`}
            className="absolute w-1 h-1 rounded-full bg-white/60"
            initial={{
              x: (i - 3) * 40 + Math.random() * 20,
              y: -60,
              opacity: 0,
            }}
            animate={{
              y: 120,
              opacity: [0, 1, 1, 0],
            }}
            transition={{ duration: 1.8, delay: 0.5 + i * 0.15, ease: "easeIn" }}
          />
        ))}

        {/* Double-ring checkmark */}
        <motion.div
          className="relative w-28 h-28 flex items-center justify-center mb-6"
          initial={{ scale: 0, rotate: -90 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: "spring", stiffness: 180, damping: 14, delay: 0.05 }}
        >
          {/* Outer ring */}
          <motion.div
            className="absolute inset-0 rounded-full border-2 border-indigo-500/50"
            initial={{ scale: 0.5, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.1, duration: 0.4 }}
          />
          {/* Inner ring */}
          <motion.div
            className="absolute inset-2 rounded-full border-2 border-violet-400"
            initial={{ scale: 0.5, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.2, duration: 0.4 }}
          />
          {/* Fill glow */}
          <motion.div
            className="absolute inset-3 rounded-full bg-gradient-to-br from-indigo-600/25 to-violet-600/25"
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.3, duration: 0.3 }}
          />
          {/* Checkmark */}
          <svg className="w-14 h-14 text-white relative z-10" viewBox="0 0 24 24" fill="none">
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

        {/* Title */}
        <motion.p
          className="text-2xl font-bold text-white mb-1"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.55, duration: 0.35 }}
        >
          All Settled! 🎉
        </motion.p>

        {/* Subtitle */}
        <motion.p
          className="text-sm text-zinc-400 mb-4"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.65, duration: 0.3 }}
        >
          Balance with <span className="text-white font-medium">{friendName?.username || "friend"}</span> is clear
        </motion.p>

        {/* Settled amount card */}
        <motion.div
          className="flex flex-col items-center bg-zinc-900/60 border border-white/10 rounded-2xl px-8 py-5 backdrop-blur-sm"
          initial={{ opacity: 0, y: 15, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ delay: 0.75, type: "spring", stiffness: 200, damping: 20 }}
        >
          <span className="text-[10px] uppercase tracking-[0.15em] text-zinc-500 mb-2">Amount Cleared</span>
          <motion.span
            className="text-3xl font-mono font-bold text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-violet-400"
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.9, type: "spring", stiffness: 200, damping: 12 }}
          >
            ₹{amount.toFixed(2)}
          </motion.span>
          <div className="flex items-center gap-2 mt-3">
            <motion.div
              className="h-px bg-zinc-700 flex-1"
              initial={{ width: 0 }}
              animate={{ width: 40 }}
              transition={{ delay: 1.0, duration: 0.3 }}
            />
            <motion.span
              className="text-xs font-mono text-emerald-400 font-bold"
              initial={{ opacity: 0, scale: 0 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 1.1, type: "spring", stiffness: 300, damping: 15 }}
            >
              ₹0.00
            </motion.span>
            <motion.div
              className="h-px bg-zinc-700 flex-1"
              initial={{ width: 0 }}
              animate={{ width: 40 }}
              transition={{ delay: 1.0, duration: 0.3 }}
            />
          </div>
          <motion.span
            className="text-[10px] text-emerald-400/70 mt-1 uppercase tracking-wider"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.15 }}
          >
            New Balance
          </motion.span>
        </motion.div>

        {/* Dismiss hint */}
        <motion.p
          className="text-xs text-zinc-600 mt-5"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.3 }}
        >
          Tap anywhere to dismiss
        </motion.p>
      </motion.div>
    </AnimatePresence>
  );
};