import { motion, AnimatePresence } from "framer-motion";

/**
 * Success celebration overlay shown after an expense is created.
 * Renders rings, confetti, checkmark and the amount card, animated.
 */
export const SuccessOverlay = ({ successOverlay, mode }) => {
    if (!successOverlay) return null;

    return (
        <AnimatePresence>
            {successOverlay && (
                <motion.div
                    className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-zinc-900 rounded-2xl overflow-hidden"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                >
                    {/* Background glow */}
                    <motion.div
                        className="absolute w-64 h-64 rounded-full bg-emerald-500/15 blur-3xl"
                        initial={{ scale: 0, opacity: 0 }}
                        animate={{ scale: 2.5, opacity: 1 }}
                        transition={{ duration: 1, ease: "easeOut" }}
                    />

                    {/* Expanding rings */}
                    {[0, 1, 2].map((i) => (
                        <motion.div
                            key={i}
                            className="absolute w-28 h-28 rounded-full border border-emerald-500/30"
                            initial={{ scale: 0, opacity: 0.8 }}
                            animate={{ scale: 3.5 + i, opacity: 0 }}
                            transition={{ duration: 1.5, delay: 0.2 + i * 0.15, ease: "easeOut" }}
                        />
                    ))}

                    {/* Confetti particles */}
                    {[...Array(10)].map((_, i) => (
                        <motion.div
                            key={`confetti-${i}`}
                            className="absolute w-2 h-2 rounded-full"
                            style={{
                                background: ['#34d399', '#60a5fa', '#a78bfa', '#f472b6', '#fbbf24'][i % 5],
                            }}
                            initial={{ scale: 0, x: 0, y: 0, opacity: 1 }}
                            animate={{
                                scale: [0, 1.5, 0.8],
                                x: Math.cos((i * Math.PI * 2) / 10) * 100,
                                y: Math.sin((i * Math.PI * 2) / 10) * 100,
                                opacity: [1, 1, 0],
                            }}
                            transition={{ duration: 1, delay: 0.3, ease: "easeOut" }}
                        />
                    ))}

                    {/* Checkmark circle */}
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
                                strokeWidth={2.5}
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                initial={{ pathLength: 0 }}
                                animate={{ pathLength: 1 }}
                                transition={{ delay: 0.4, duration: 0.4, ease: "easeOut" }}
                            />
                        </svg>
                    </motion.div>

                    {/* Text */}
                    <motion.h3
                        className="text-xl font-bold text-white mb-1 z-10"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.5 }}
                    >
                        Expense Added! 🎉
                    </motion.h3>
                    <motion.p
                        className="text-zinc-400 text-sm mb-6 z-10"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 0.6 }}
                    >
                        {mode === "personal" ? "Personal expense tracked successfully" : "Shared expense recorded successfully"}
                    </motion.p>

                    {/* Amount card */}
                    <motion.div
                        className="bg-zinc-800/80 border border-emerald-500/20 rounded-xl px-6 py-4 text-center z-10"
                        initial={{ opacity: 0, y: 15, scale: 0.9 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        transition={{ delay: 0.65, type: "spring", stiffness: 200 }}
                    >
                        <p className="text-xs text-zinc-500 uppercase tracking-widest font-bold mb-1">
                            Amount
                        </p>
                        <p className="text-3xl font-bold text-emerald-400 font-mono">
                            ₹{successOverlay.amount.toFixed(2)}
                        </p>
                        <p className="text-xs text-zinc-400 mt-1 truncate max-w-[200px]">
                            {successOverlay.description}
                        </p>
                    </motion.div>

                    {/* Redirect hint */}
                    <motion.p
                        className="text-zinc-600 text-xs mt-5 z-10"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 1 }}
                    >
                        Redirecting to your expenses...
                    </motion.p>
                </motion.div>
            )}
        </AnimatePresence>
    );
};
