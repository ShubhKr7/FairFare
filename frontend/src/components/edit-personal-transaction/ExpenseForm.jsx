import { motion } from "framer-motion";
import { Loader2, Receipt, Clock } from "lucide-react";
import DatePicker from "../DatePicker";

/**
 * The editable form: amount hero, label/description, date, time, and the
 * save button.
 *
 * Props: { form, setForm, handleSave, isLoading }
 */
export const ExpenseForm = ({ form, setForm, handleSave, isLoading }) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.1 }}
      className="space-y-6"
    >
      {/* Amount Hero */}
      <div className="bg-zinc-900/40 border border-white/5 rounded-3xl p-8 flex flex-col items-center justify-center relative group overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
        <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-[0.2em] mb-4">
          Total Amount
        </span>
        <div className="flex items-center gap-3">
          <span className="text-3xl text-zinc-600 font-mono">₹</span>
          <input
            type="number"
            value={form.amount}
            onChange={(e) => setForm({ ...form, amount: e.target.value })}
            className="bg-transparent text-5xl sm:text-6xl font-black text-white placeholder-zinc-800 focus:outline-none w-full max-w-[200px] text-center font-mono"
            placeholder="0"
            autoFocus
          />
        </div>
      </div>

      {/* Details Card */}
      <div className="bg-zinc-900/40 border border-white/5 rounded-2xl p-5 space-y-5 backdrop-blur-sm">
        <div className="group">
          <label className="text-[10px] font-bold text-zinc-500 mb-2 block uppercase tracking-widest ml-1">
            Label / Description
          </label>
          <div className="relative">
            <Receipt className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-600 group-focus-within:text-indigo-400 transition-colors" />
            <input
              type="text"
              value={form.description}
              onChange={(e) =>
                setForm({ ...form, description: e.target.value })
              }
              className="w-full bg-zinc-950/50 border border-white/10 rounded-xl py-3.5 pl-10 pr-4 text-sm text-white focus:outline-none focus:border-indigo-500/50 transition-all font-medium"
              placeholder="What was this for?"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="group">
            <label className="text-[10px] font-bold text-zinc-500 mb-2 block uppercase tracking-widest ml-1">
              Date
            </label>
            <DatePicker
              value={form.date}
              onChange={(val) => setForm({ ...form, date: val })}
              buttonClassName="bg-zinc-950/50 border-white/10 py-3.5"
            />
          </div>
          <div className="group">
            <label className="text-[10px] font-bold text-zinc-500 mb-2 block uppercase tracking-widest ml-1">
              Time
            </label>
            <div className="relative">
              <Clock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-600" />
              <input
                type="time"
                value={form.time}
                onChange={(e) => setForm({ ...form, time: e.target.value })}
                className="w-full bg-zinc-950/50 border border-white/10 rounded-xl py-3.5 pl-10 pr-4 text-sm text-white focus:outline-none focus:border-indigo-500/50 transition-all [color-scheme:dark]"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="pt-6">
        <button
          onClick={handleSave}
          disabled={isLoading}
          className="w-full bg-white text-black font-black py-4 rounded-2xl uppercase tracking-[0.2em] text-xs shadow-xl hover:bg-zinc-200 active:scale-[0.98] transition-all disabled:opacity-50 disabled:cursor-not-allowed group flex items-center justify-center gap-2"
        >
          {isLoading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            "Update Protocol"
          )}
        </button>
      </div>
    </motion.div>
  );
};

export default ExpenseForm;
