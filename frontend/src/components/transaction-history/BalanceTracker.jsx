import { motion } from "framer-motion";
import { FaShareAlt } from "react-icons/fa";

export const BalanceTracker = ({
  netBalance,
  loading,
  handleShareBalance,
  getBalanceDisplay,
}) => {
  return (
    <motion.div
      initial={{ opacity: 0, x: 30 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1], delay: 0.1 }}
      className="relative z-10 py-2 bg-zinc-950/50 border-b border-white/5 backdrop-blur-sm"
    >
      <div
        id="balance-ticker-card"
        className="max-w-3xl mx-auto px-4 flex items-center justify-center gap-2"
      >
        <span className="text-[9px] font-bold uppercase tracking-[0.15em] text-zinc-500">
          Net
        </span>
        <div
          className={`text-4xl font-mono font-medium tracking-tighter ${netBalance >= 0
            ? "text-emerald-400 drop-shadow-[0_0_15px_rgba(52,211,153,0.3)]"
            : "text-rose-400 drop-shadow-[0_0_15px_rgba(251,113,133,0.3)]"
            }`}
        >
          {netBalance >= 0 ? "+" : "-"}₹{Math.abs(netBalance).toFixed(2)}
        </div>
        <span className="text-[10px] text-zinc-500 font-medium">
          {netBalance >= 0 ? "to collect" : "to pay"}
        </span>

        {/* Share Balance Button */}
        <button
          data-ignore-screenshot="true"
          onClick={handleShareBalance}
          className="p-1.5 rounded-lg bg-zinc-800/50 hover:bg-indigo-500/10 text-zinc-400 hover:text-indigo-400 border border-transparent hover:border-indigo-500/20 transition-all"
          title="Share Balance"
        >
          <FaShareAlt size={12} />
        </button>
      </div>
    </motion.div>
  );
};

export default BalanceTracker;