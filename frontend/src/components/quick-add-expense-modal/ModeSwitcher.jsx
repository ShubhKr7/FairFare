import { motion } from "framer-motion";
import { Sparkles, Wallet, Users } from "lucide-react";

/**
 * The "switch modes" grid: jump between personal, friends and group
 * selection without losing the entered data.
 */
export const ModeSwitcher = ({ mode, setMode }) => {
    return (
        <div className="grid grid-cols-2 gap-3">
            {(mode === "personal" || mode === "friends") && mode !== "friends" && (
                <motion.button
                    type="button"
                    onClick={() => setMode("friends")}
                    className="flex items-center gap-3 px-4 py-3 rounded-xl bg-zinc-950/50 border border-white/5 hover:border-amber-500/30 hover:bg-amber-500/5 transition-all group"
                    whileTap={{ scale: 0.98 }}
                >
                    <div className="w-8 h-8 rounded-lg bg-amber-500/10 flex items-center justify-center text-amber-400 group-hover:bg-amber-500/20 transition-colors">
                        <Sparkles className="w-4 h-4" />
                    </div>
                    <span className="text-xs text-zinc-400 group-hover:text-amber-300 font-medium transition-colors">
                        Split with Friends?
                    </span>
                </motion.button>
            )}

            {mode !== "personal" && (
                <motion.button
                    type="button"
                    onClick={() => setMode("personal")}
                    className="flex items-center gap-3 px-4 py-3 rounded-xl bg-zinc-950/50 border border-white/5 hover:border-emerald-500/30 hover:bg-emerald-500/5 transition-all group"
                    whileTap={{ scale: 0.98 }}
                >
                    <div className="w-8 h-8 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-400 group-hover:bg-emerald-500/20 transition-colors">
                        <Wallet className="w-4 h-4" />
                    </div>
                    <span className="text-xs text-zinc-400 group-hover:text-emerald-300 font-medium transition-colors">
                        Personal?
                    </span>
                </motion.button>
            )}

            <motion.button
                type="button"
                onClick={() => setMode("group")}
                className="flex items-center gap-3 px-4 py-3 rounded-xl bg-zinc-950/50 border border-white/5 hover:border-indigo-500/30 hover:bg-indigo-500/5 transition-all group"
                whileTap={{ scale: 0.98 }}
            >
                <div className="w-8 h-8 rounded-lg bg-indigo-500/10 flex items-center justify-center text-indigo-400 group-hover:bg-indigo-500/20 transition-colors">
                    <Users className="w-4 h-4" />
                </div>
                <span className="text-xs text-zinc-400 group-hover:text-indigo-300 font-medium transition-colors">
                    Add to Group?
                </span>
            </motion.button>
        </div>
    );
};
