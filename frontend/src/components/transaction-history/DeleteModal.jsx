import { AnimatePresence } from "framer-motion";
import { motion } from "framer-motion";
import { Trash2 } from "lucide-react";

export const DeleteModal = ({ deleteConfirm, loading, handleDeleteExpense, setDeleteConfirm, getBalanceDisplay, netBalance, friendName, friendId, userId }) => {
  if (!deleteConfirm) return null;

  const isDeletePayerUser =
    (deleteConfirm.paidBy?._id || deleteConfirm.paidBy) === userId;
  const owedEntry = isDeletePayerUser
    ? deleteConfirm.owedBy?.find((o) => (o.user?._id || o.user) === friendId)
    : deleteConfirm.owedBy?.find((o) => (o.user?._id || o.user) === userId);
  const deleteTxAmount = owedEntry
    ? owedEntry.amount
    : deleteConfirm.amount || 0;
  const projectedBalance = isDeletePayerUser
    ? netBalance - deleteTxAmount
    : netBalance + deleteTxAmount;

  const currentDisplay = getBalanceDisplay(netBalance);
  const projectedDisplay = getBalanceDisplay(projectedBalance);

  return (
    <AnimatePresence>
      <motion.div
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
        onClick={() => setDeleteConfirm(null)}
      >
        <motion.div
          className="w-full max-w-sm bg-zinc-900 border border-white/10 rounded-3xl p-6 sm:p-7 shadow-2xl relative overflow-hidden"
          initial={{ opacity: 0, scale: 0.85, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9, y: 10 }}
          transition={{ type: "spring", stiffness: 300, damping: 24 }}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Top accent line */}
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-red-500/50 to-transparent" />

          <div className="flex flex-col items-center text-center mb-5">
            <div className="w-14 h-14 bg-red-500/10 rounded-full flex items-center justify-center mb-3 ring-2 ring-red-500/20 ring-offset-4 ring-offset-zinc-900">
              <Trash2 className="w-6 h-6 text-red-400" />
            </div>
            <h3 className="text-xl font-bold text-white tracking-tight">
              Delete Transaction?
            </h3>
            <p className="text-zinc-400 text-xs mt-1">
              Do you want to delete this expense?
            </p>
          </div>

          {/* Expense Details Card */}
          <div className="bg-zinc-800/50 border border-white/5 rounded-2xl p-4 mb-4">
            <div className="flex items-center justify-between mb-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                Expense Title
              </span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-zinc-700/50 text-zinc-300 font-medium">
                {isDeletePayerUser ? "You Paid" : `${friendName?.username || "Friend"} Paid`}
              </span>
            </div>
            <p className="text-white font-bold text-base truncate mb-3">
              {deleteConfirm.title || "Untitled Transaction"}
            </p>
            <div className="flex items-baseline justify-between border-t border-white/5 pt-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                Amount
              </span>
              <span className="text-2xl font-mono font-bold text-red-400">
                ₹{deleteTxAmount.toFixed(2)}
              </span>
            </div>
          </div>

          {/* Balance Impact Card */}
          <div className="bg-indigo-950/20 border border-indigo-500/20 rounded-2xl p-4 mb-4">
            <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-400 block mb-2">
              Balance Impact (Net Position)
            </span>

            <div className="grid grid-cols-2 gap-2 bg-zinc-900/70 p-2.5 rounded-xl border border-white/5">
              <div>
                <span className="text-[9px] text-zinc-500 uppercase tracking-wider block">
                  Current
                </span>
                <span className={`text-sm font-mono font-bold ${currentDisplay.colorClass}`}>
                  {currentDisplay.formatted}
                </span>
                <span className="text-[10px] text-zinc-400 block truncate">
                  {currentDisplay.label}
                </span>
              </div>
              <div className="border-l border-white/5 pl-2.5">
                <span className="text-[9px] text-indigo-400 uppercase tracking-wider block">
                  New Balance
                </span>
                <span className={`text-sm font-mono font-bold ${projectedDisplay.colorClass}`}>
                  {projectedDisplay.formatted}
                </span>
                <span className="text-[10px] text-zinc-400 block truncate">
                  {projectedDisplay.label}
                </span>
              </div>
            </div>

            <p className="text-[11px] text-zinc-400 mt-2.5 leading-relaxed">
              This action will update the balance. The new balance of{" "}
              <strong className="text-white font-mono">{projectedDisplay.formatted}</strong>{" "}
              will be reflected under <strong className="text-white">Net Position</strong> at the top of this screen.
            </p>
          </div>

          {/* Warning */}
          <div className="bg-red-500/10 border border-red-500/20 rounded-xl px-3 py-2.5 mb-5">
            <p className="text-[11px] text-red-300 leading-tight">
              ⚠️ Once deleted, the transaction won't be visible and cannot be accessed forever.
            </p>
          </div>

          {/* Action buttons */}
          <div className="flex gap-3">
            <button
              onClick={() => setDeleteConfirm(null)}
              className="flex-1 py-3 rounded-xl bg-zinc-800 border border-white/5 text-zinc-300 hover:text-white hover:bg-zinc-700 transition-all font-semibold text-xs uppercase tracking-wider"
            >
              Cancel
            </button>
            <button
              onClick={handleDeleteExpense}
              disabled={loading}
              className="flex-1 py-3 rounded-xl bg-red-600 hover:bg-red-500 text-white shadow-lg shadow-red-500/20 transition-all font-semibold text-xs uppercase tracking-wider active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Delete
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};