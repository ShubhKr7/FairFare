import { motion, AnimatePresence } from "framer-motion";
import { Pencil } from "lucide-react";
import DatePicker from "../DatePicker";

/**
 * The edit-ledger dialog (label, amount, date, time) for a transaction.
 *
 * Props: { editExpense, setEditExpense, editForm, setEditForm, saveEditExpense }
 */
export const EditExpenseModal = ({
  editExpense,
  setEditExpense,
  editForm,
  setEditForm,
  saveEditExpense,
}) => {
  return (
    <AnimatePresence>
      {editExpense && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4"
          onClick={() => setEditExpense(null)}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 30 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 30 }}
            transition={{
              type: "spring",
              damping: 25,
              stiffness: 300,
              mass: 0.8,
            }}
            className="bg-zinc-900 border border-white/10 rounded-3xl p-8 max-w-sm w-full shadow-2xl relative overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-indigo-500/50 to-transparent" />

            <div className="flex items-center gap-4 mb-8">
              <div className="w-12 h-12 bg-indigo-500/10 rounded-2xl flex items-center justify-center border border-indigo-500/20 shadow-lg">
                <Pencil className="w-6 h-6 text-indigo-400" />
              </div>
              <div>
                <h3 className="text-xl font-black text-white uppercase tracking-tight">
                  Edit Ledger
                </h3>
                <p className="text-zinc-500 text-[10px] font-bold uppercase tracking-widest">
                  Updating Entry ID: {editExpense._id.slice(-6)}
                </p>
              </div>
            </div>

            <div className="space-y-5 mb-10">
              <div className="group">
                <label className="text-[10px] font-bold text-zinc-500 mb-2 block uppercase tracking-[0.2em] ml-1">
                  Label
                </label>
                <input
                  type="text"
                  value={editForm.description}
                  onChange={(e) =>
                    setEditForm({
                      ...editForm,
                      description: e.target.value,
                    })
                  }
                  className="w-full px-4 py-3.5 bg-zinc-950 border border-white/10 rounded-2xl focus:outline-none focus:border-indigo-500/50 text-sm text-white font-medium transition-colors"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold text-zinc-500 mb-2 block uppercase tracking-[0.2em] ml-1">
                  Credits (₹)
                </label>
                <input
                  type="number"
                  value={editForm.amount}
                  onChange={(e) =>
                    setEditForm({ ...editForm, amount: e.target.value })
                  }
                  className="w-full px-4 py-3.5 bg-zinc-950 border border-white/10 rounded-2xl focus:outline-none focus:border-green-500/50 text-lg font-black text-white font-mono transition-colors"
                />
              </div>
              <div className="flex gap-4">
                <div className="flex-1">
                  <DatePicker
                    label="Date"
                    placeholder="Pick date"
                    value={editForm.date}
                    onChange={(val) => setEditForm({ ...editForm, date: val })}
                    labelClassName="text-[10px] font-bold text-zinc-500 mb-2 block uppercase tracking-[0.2em] ml-1"
                    buttonClassName="bg-zinc-950 border border-white/10 rounded-2xl py-3.5"
                  />
                </div>
                <div className="flex-1">
                  <label className="text-[10px] font-bold text-zinc-500 mb-2 block uppercase tracking-[0.2em] ml-1">
                    Time
                  </label>
                  <input
                    type="time"
                    value={editForm.time}
                    onChange={(e) =>
                      setEditForm({ ...editForm, time: e.target.value })
                    }
                    className="w-full px-3 py-3 bg-zinc-950 border border-white/10 rounded-2xl focus:outline-none focus:border-indigo-500/50 text-sm text-zinc-300 font-mono [color-scheme:dark]"
                  />
                </div>
              </div>
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => setEditExpense(null)}
                className="flex-1 px-4 py-4 rounded-2xl bg-zinc-800 border border-white/5 text-zinc-400 hover:text-zinc-200 transition-all font-bold text-xs uppercase tracking-widest"
              >
                Discard
              </button>
              <button
                onClick={saveEditExpense}
                className="flex-1 px-4 py-4 rounded-2xl bg-gradient-to-r from-indigo-600 to-indigo-500 text-white shadow-lg shadow-indigo-500/20 transition-all font-bold text-xs uppercase tracking-widest active:scale-95"
              >
                Commit
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default EditExpenseModal;
