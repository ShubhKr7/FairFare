import { motion, AnimatePresence } from "framer-motion";
import { Trash2 } from "lucide-react";

/**
 * The delete-confirmation dialog ("Purge Records?").
 *
 * Props: { deleteConfirm, setDeleteConfirm, deleteExpense }
 */
export const DeleteConfirmModal = ({
  deleteConfirm,
  setDeleteConfirm,
  deleteExpense,
}) => {
  return (
    <AnimatePresence>
      {deleteConfirm && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4"
          onClick={() => setDeleteConfirm(null)}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            transition={{
              type: "spring",
              damping: 25,
              stiffness: 300,
              mass: 0.8,
            }}
            className="bg-zinc-900 border border-white/10 rounded-3xl p-8 max-w-sm w-full shadow-2xl relative overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-red-500/50 to-transparent" />

            <div className="flex flex-col items-center text-center mb-6">
              <div className="w-16 h-16 bg-red-500/10 rounded-full flex items-center justify-center mb-4 ring-2 ring-red-500/20 ring-offset-4 ring-offset-zinc-900">
                <Trash2 className="w-7 h-7 text-red-400" />
              </div>
              <h3 className="text-xl font-black text-white uppercase tracking-tight">
                Purge Records?
              </h3>
              <p className="text-zinc-500 text-xs mt-2 font-medium">
                This action will permanently delete the transaction.
              </p>
            </div>

            <div className="bg-zinc-800/40 border border-white/5 rounded-2xl p-4 mb-8">
              <p className="text-zinc-400 text-[10px] font-bold uppercase tracking-widest mb-1">
                Transaction Label
              </p>
              <p className="text-zinc-100 font-bold text-base truncate">
                {deleteConfirm.title || deleteConfirm.description}
              </p>
              <div className="mt-3 flex items-center justify-between">
                <p className="text-zinc-400 text-[10px] font-bold uppercase tracking-widest">
                  Cost
                </p>
                <p className="text-red-400 font-black text-2xl font-mono">
                  ₹{deleteConfirm.amount.toFixed(2)}
                </p>
              </div>
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => setDeleteConfirm(null)}
                className="flex-1 px-4 py-3.5 rounded-2xl bg-zinc-800 border border-white/5 text-zinc-400 hover:text-white hover:bg-zinc-700 transition-all font-bold text-xs uppercase tracking-widest"
              >
                Retreat
              </button>
              <button
                onClick={deleteExpense}
                className="flex-1 px-4 py-3.5 rounded-2xl bg-red-600 hover:bg-red-500 text-white shadow-lg shadow-red-500/20 transition-all font-bold text-xs uppercase tracking-widest active:scale-95"
              >
                Purge
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default DeleteConfirmModal;
