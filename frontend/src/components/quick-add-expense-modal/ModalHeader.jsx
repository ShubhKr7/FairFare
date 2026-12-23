import { X, Sparkles, Users, Wallet, ArrowLeft } from "lucide-react";
import { motion } from "framer-motion";

/**
 * Modal header: back button (group mode), mode icon + title, close button.
 */
export const ModalHeader = ({ mode, setMode, handleClose }) => {
    return (
        <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1, duration: 0.3, ease: "easeOut" }}
            className="p-4 border-b border-white/5 flex items-center justify-between bg-zinc-900/50"
        >
            <div className="flex items-center gap-3">
                {mode === "group" && (
                    <motion.button
                        onClick={() => setMode("personal")}
                        className="p-1.5 hover:bg-white/5 rounded-lg transition-colors text-zinc-400 hover:text-white"
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        whileTap={{ scale: 0.9 }}
                    >
                        <ArrowLeft className="w-4 h-4" />
                    </motion.button>
                )}
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${mode === "personal" ? "bg-emerald-500/10 text-emerald-400" : mode === "friends" ? "bg-amber-500/10 text-amber-400" : "bg-indigo-500/10 text-indigo-400"} transition-colors`}>
                    {mode === "personal" ? <Wallet className="w-5 h-5" /> : mode === "friends" ? <Sparkles className="w-5 h-5" /> : <Users className="w-5 h-5" />}
                </div>
                <div>
                    <h2 className="text-lg font-bold text-white tracking-tight">
                        {mode === "personal" ? "Quick Expense" : mode === "friends" ? "Split with Friends" : "Choose a Group"}
                    </h2>
                    <p className="text-[10px] text-zinc-500 font-medium uppercase tracking-wider">
                        {mode === "personal" ? "Personal • Powered by AI" : mode === "friends" ? "No group needed • Shared" : "Select a group to add expense"}
                    </p>
                </div>
            </div>
            <button onClick={handleClose} className="p-2 hover:bg-white/5 rounded-lg transition-colors text-zinc-500">
                <X className="w-5 h-5" />
            </button>
        </motion.div>
    );
};
