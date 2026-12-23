import { Receipt, CheckCircle, Loader2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import Cookies from "js-cookie";

/**
 * The manual details form: amount, unequal-split fixed amounts,
 * description, who-paid selector and the submit button.
 */
export const ManualForm = ({
    mode,
    showManual,
    setShowManual,
    amount,
    setAmount,
    description,
    setDescription,
    splitMode,
    customAmounts,
    setCustomAmounts,
    selectedFriends,
    friends,
    includeMe,
    paidBy,
    setPaidBy,
    user,
    loading,
    highlightFields,
    handleSubmit,
}) => {
    const totalCustom = Object.values(customAmounts).reduce((a, b) => Number(a) + Number(b), 0);
    const splitMismatch = mode === "friends" && splitMode === "unequally" && amount && Math.abs(totalCustom - Number(amount)) > 0.01;

    return (
        <>
            {/* Manual toggle */}
            <div className="flex justify-center">
                <button
                    type="button"
                    onClick={() => setShowManual(!showManual)}
                    className={`text-[11px] font-bold text-zinc-500 hover:text-${mode === "friends" ? "amber" : "emerald"}-400 transition-colors uppercase tracking-[0.2em] flex items-center gap-2`}
                >
                    {showManual ? "Hide details" : "Show details"}
                    <motion.div
                        animate={{ rotate: showManual ? 180 : 0 }}
                        transition={{ duration: 0.25 }}
                    >↓</motion.div>
                </button>
            </div>

            {/* Manual Fields */}
            <AnimatePresence>
                {showManual && (
                    <motion.form
                        onSubmit={handleSubmit}
                        className="flex flex-col gap-5"
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                    >
                        {/* Amount */}
                        <motion.div
                            className={`transition-all duration-500 ${highlightFields ? `scale-[1.02] ring-2 ring-${mode === "friends" ? "amber" : "emerald"}-500/50 rounded-2xl` : ''}`}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.05 }}
                        >
                            <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-500 mb-2 block px-1">Amount (₹)</label>
                            <input
                                type="number"
                                value={amount}
                                onChange={(e) => setAmount(e.target.value)}
                                onBlur={() => {
                                    if (amount && !isNaN(amount)) {
                                        setAmount(prev => (!isNaN(prev) && prev !== "") ? Number(prev).toFixed(2) : prev);
                                    }
                                }}
                                placeholder="0"
                                className={`w-full bg-zinc-950 border border-white/10 rounded-2xl p-4 text-3xl font-bold text-white text-center focus:outline-none focus:border-${mode === "friends" ? "amber" : "emerald"}-500/50 transition-colors`}
                            />
                        </motion.div>

                        {splitMode === "unequally" && (
                            <div className="flex flex-col gap-3 p-4 bg-zinc-950/50 rounded-2xl border border-white/5">
                                <div className="flex items-center justify-between mb-1">
                                    <h4 className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">Fixed Amounts</h4>
                                    <div className={`text-[10px] font-bold uppercase tracking-widest ${Math.abs(totalCustom - Number(amount)) < 0.01 ? 'text-emerald-500' : 'text-amber-500'}`}>
                                        {amount ? `Total: ₹${amount}` : 'Enter Total Amount First'}
                                    </div>
                                </div>

                                {/* Me in unequal input */}
                                {includeMe && (
                                    <div className="flex items-center gap-4 py-2 border-b border-white/5">
                                        <div className="w-8 h-8 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center text-[10px] font-bold">You</div>
                                        <span className="text-sm text-zinc-300 flex-1">Your Share</span>
                                        <div className="relative w-24">
                                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-600 text-[10px]">₹</span>
                                            <input
                                                type="number"
                                                value={customAmounts[Cookies.get("id")] || ""}
                                                onChange={(e) => setCustomAmounts(prev => ({ ...prev, [Cookies.get("id")]: e.target.value }))}
                                                onBlur={() => {
                                                    const val = customAmounts[Cookies.get("id")];
                                                    if (val && !isNaN(val)) {
                                                        setCustomAmounts(prev => ({ ...prev, [Cookies.get("id")]: Number(val).toFixed(2) }));
                                                    }
                                                }}
                                                className="w-full bg-zinc-950 border border-white/10 rounded-lg py-1.5 pl-6 pr-2 text-white font-mono text-sm focus:outline-none focus:border-amber-500/50"
                                                placeholder="0"
                                                autoFocus={mode === "friends" && splitMode === "unequally"}
                                            />
                                        </div>
                                    </div>
                                )}

                                {selectedFriends.map(id => {
                                    const friendObj = friends.find(f => f.friend?._id === id);
                                    return (
                                        <div key={id} className="flex items-center gap-4 py-2 border-b last:border-b-0 border-white/5">
                                            <div className="w-8 h-8 rounded-full overflow-hidden bg-amber-500/10 border border-amber-500/20 flex-shrink-0 flex items-center justify-center">
                                                {friendObj?.friend?.profilePhotoUrl ? (
                                                    <img src={friendObj.friend.profilePhotoUrl} alt="" className="w-full h-full object-cover" />
                                                ) : (
                                                    <span className="text-[10px] font-bold text-amber-400">
                                                        {friendObj?.friend?.username?.[0]?.toUpperCase()}
                                                    </span>
                                                )}
                                            </div>
                                            <span className="text-sm text-zinc-300 flex-1 truncate">{friendObj?.friend?.username}</span>
                                            <div className="relative w-24">
                                                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-600 text-[10px]">₹</span>
                                                <input
                                                    type="number"
                                                    value={customAmounts[id] || ""}
                                                    onChange={(e) => setCustomAmounts(prev => ({ ...prev, [id]: e.target.value }))}
                                                    onBlur={() => {
                                                        const val = customAmounts[id];
                                                        if (val && !isNaN(val)) {
                                                            setCustomAmounts(prev => ({ ...prev, [id]: Number(val).toFixed(2) }));
                                                        }
                                                    }}
                                                    className="w-full bg-zinc-950 border border-white/10 rounded-lg py-1.5 pl-6 pr-2 text-white font-mono text-sm focus:outline-none focus:border-amber-500/50"
                                                    placeholder="0"
                                                />
                                            </div>
                                        </div>
                                    );
                                })}
                                {mode === "friends" && splitMode === "unequally" && amount && (() => {
                                    const diff = Number(amount) - totalCustom;
                                    if (Math.abs(diff) > 0.01) {
                                        const isShort = diff > 0;
                                        return (
                                            <div className="px-2 py-1 text-[10px] text-amber-500 italic flex items-center gap-1.5 bg-amber-500/5 rounded-lg border border-amber-500/10">
                                                <div className="w-1 h-1 rounded-full bg-amber-500 animate-pulse" />
                                                <span>Difference: <span className="font-bold">₹{Math.abs(diff).toFixed(2)} {isShort ? 'short' : 'over'}</span> from total</span>
                                            </div>
                                        );
                                    }
                                    return (
                                        <div className="px-2 py-1.5 text-[10px] text-emerald-500 italic flex items-center gap-1.5 font-bold bg-emerald-500/5 rounded-lg border border-emerald-500/10">
                                            <CheckCircle className="w-3 h-3" />
                                            Exactly matched! ₹{totalCustom.toFixed(2)} total.
                                        </div>
                                    );
                                })()}
                            </div>
                        )}

                        {/* Description */}
                        <motion.div
                            className={`transition-all duration-500 delay-75 ${highlightFields ? `scale-[1.02] ring-2 ring-${mode === "friends" ? "amber" : "emerald"}-500/50 rounded-2xl` : ''}`}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.1 }}
                        >
                            <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-500 mb-2 block px-1">Description</label>
                            <div className="relative">
                                <div className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500">
                                    <Receipt className="w-4 h-4" />
                                </div>
                                <input
                                    type="text"
                                    value={description}
                                    onChange={(e) => setDescription(e.target.value)}
                                    placeholder="What did you spend on?"
                                    className={`w-full bg-zinc-950 border border-white/10 rounded-2xl pl-12 pr-4 py-4 text-white placeholder:text-zinc-600 focus:outline-none focus:border-${mode === "friends" ? "amber" : "emerald"}-500/50 transition-colors`}
                                />
                            </div>
                        </motion.div>

                        {/* Who Paid Selection */}
                        {mode === "friends" && (
                            <motion.div
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: 0.12 }}
                            >
                                <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-500 mb-3 block px-1">Who paid?</label>
                                <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide py-1">
                                    <button
                                        type="button"
                                        onClick={() => setPaidBy(Cookies.get("id"))}
                                        className={`flex-shrink-0 px-4 py-3 rounded-xl border transition-all flex flex-col items-center gap-1 min-w-[80px] ${paidBy === Cookies.get("id") ? 'bg-amber-500 border-amber-500 text-white shadow-lg shadow-amber-500/20' : 'bg-zinc-950 border-white/5 text-zinc-400 hover:border-amber-500/30'}`}
                                    >
                                        <div className={`w-8 h-8 rounded-full overflow-hidden flex items-center justify-center text-xs font-bold ${paidBy === Cookies.get("id") ? 'bg-white/20' : 'bg-zinc-800'}`}>
                                            {user?.profilePhotoUrl ? (
                                                <img src={user.profilePhotoUrl} alt="" className="w-full h-full object-cover" />
                                            ) : "You"}
                                        </div>
                                        <span className="text-[10px] font-medium truncate w-full text-center">Me</span>
                                    </button>
                                    {selectedFriends.map(id => {
                                        const friendObj = friends.find(f => f.friend?._id === id);
                                        const isPayer = paidBy === id;
                                        return (
                                            <button
                                                key={id}
                                                type="button"
                                                onClick={() => setPaidBy(id)}
                                                className={`flex-shrink-0 px-4 py-3 rounded-xl border transition-all flex flex-col items-center gap-1 min-w-[80px] ${isPayer ? 'bg-amber-500 border-amber-500 text-white shadow-lg shadow-amber-500/20' : 'bg-zinc-950 border-white/5 text-zinc-400 hover:border-amber-500/30'}`}
                                            >
                                                <div className={`w-8 h-8 rounded-full overflow-hidden flex items-center justify-center text-xs font-bold ${isPayer ? 'bg-white/20' : 'bg-zinc-800'}`}>
                                                    {friendObj?.friend?.profilePhotoUrl ? (
                                                        <img src={friendObj.friend.profilePhotoUrl} alt="" className="w-full h-full object-cover" />
                                                    ) : (
                                                        friendObj?.friend?.username?.[0]?.toUpperCase()
                                                    )}
                                                </div>
                                                <span className="text-[10px] font-medium truncate w-full text-center">{friendObj?.friend?.username}</span>
                                            </button>
                                        );
                                    })}
                                </div>
                            </motion.div>
                        )}

                        <motion.button
                            type="submit"
                            disabled={loading || splitMismatch}
                            className={`w-full bg-gradient-to-r ${mode === "friends"
                                ? (loading || splitMismatch
                                    ? "from-zinc-700 to-zinc-600 grayscale opacity-40 shadow-none cursor-not-allowed"
                                    : "from-amber-600 to-amber-500 hover:from-amber-500 hover:to-amber-400 shadow-amber-500/20 shadow-xl")
                                : "from-emerald-600 to-emerald-500 hover:from-emerald-500 hover:to-emerald-400 shadow-emerald-500/20 shadow-xl"
                            } text-white font-bold py-4 rounded-2xl transition-all flex items-center justify-center gap-2`}
                            whileTap={{ scale: 0.97 }}
                            whileHover={!(loading || splitMismatch) ? { scale: 1.01 } : {}}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.15 }}
                        >
                            {loading ? (
                                <Loader2 className="w-5 h-5 animate-spin" />
                            ) : (
                                <>
                                    <CheckCircle className="w-5 h-5" />
                                    {mode === "personal" ? "Add Personal Expense" : "Split with Friends"}
                                </>
                            )}
                        </motion.button>
                    </motion.form>
                )}
            </AnimatePresence>
        </>
    );
};
