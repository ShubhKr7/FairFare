import { motion } from "framer-motion";
import { Search, X, Loader2, Users, Wallet, CheckCircle, ChevronRight, Sparkles } from "lucide-react";

/**
 * The selection view (group or friends): search box, the list of
 * filtered groups/friends, the "continue with N friends" CTA and
 * the cancel link.
 */
export const SelectionView = ({
    mode,
    searchQuery,
    setSearchQuery,
    filteredTrips,
    filteredFriends,
    tripsLoading,
    friendsLoading,
    selectedFriends,
    setSelectedFriends,
    handleGroupSelect,
    setIsFriendsFormOpen,
    setMode,
}) => {
    return (
        <motion.div
            key={mode}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            transition={{ duration: 0.25 }}
            className="flex flex-col gap-4"
        >
            {/* Search */}
            <div className="relative">
                <div className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500">
                    <Search className="w-4 h-4" />
                </div>
                <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={mode === "group" ? "Search your groups..." : "Search friends..."}
                    className={`w-full bg-zinc-950 border border-white/10 rounded-2xl pl-12 pr-10 py-3.5 text-white text-sm focus:outline-none focus:border-${mode === "group" ? "indigo" : "amber"}-500/50 placeholder:text-zinc-600 transition-colors`}
                    autoFocus
                />
                {searchQuery && (
                    <button
                        type="button"
                        onClick={() => setSearchQuery("")}
                        className="absolute right-4 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white transition-colors"
                    >
                        <X className="w-4 h-4" />
                    </button>
                )}
            </div>

            {/* List */}
            <div className="space-y-2 max-h-[40vh] overflow-y-auto scrollbar-hide">
                {(tripsLoading || friendsLoading) ? (
                    <div className="flex flex-col items-center py-8 gap-2 text-zinc-500">
                        <Loader2 className="w-6 h-6 animate-spin" />
                        <span className="text-xs">Loading {mode === "group" ? "groups" : "friends"}...</span>
                    </div>
                ) : (mode === "group" ? filteredTrips : filteredFriends).length > 0 ? (
                    (mode === "group" ? filteredTrips : filteredFriends).map((item, index) => {
                        const id = mode === "group" ? item?._id : item.friend?._id;
                        const name = mode === "group" ? item.name : item.friend.username;
                        const isSelected = mode === "friends" && selectedFriends.includes(id);

                        return (
                            <motion.button
                                key={id}
                                onClick={() => {
                                    if (mode === "group") {
                                        handleGroupSelect(item);
                                    } else {
                                        setSelectedFriends(prev =>
                                            prev.includes(id) ? prev.filter(fid => fid !== id) : [...prev, id]
                                        );
                                    }
                                }}
                                className={`w-full flex items-center justify-between p-4 rounded-xl bg-zinc-950/50 border transition-all group text-left ${
                                    isSelected
                                        ? "border-amber-500/50 bg-amber-500/5"
                                        : "border-white/5 hover:border-indigo-500/30 hover:bg-indigo-500/5"
                                }`}
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: index * 0.04 }}
                                whileTap={{ scale: 0.98 }}
                            >
                                <div className="flex items-center gap-3">
                                    <div className={`w-10 h-10 rounded-xl overflow-hidden flex items-center justify-center transition-colors ${
                                        mode === "group"
                                            ? "bg-indigo-500/10 text-indigo-400 group-hover:bg-indigo-500/20"
                                            : "bg-amber-500/10 text-amber-400 group-hover:bg-amber-500/20"
                                    }`}>
                                        {mode === "group" ? (
                                            <Users className="w-5 h-5" />
                                        ) : (
                                            item.friend?.profilePhotoUrl ? (
                                                <img src={item.friend.profilePhotoUrl} alt="" className="w-full h-full object-cover" />
                                            ) : (
                                                <span className="text-sm font-bold uppercase">{item.friend?.username?.[0]}</span>
                                            )
                                        )}
                                    </div>
                                    <div>
                                        <p className="text-sm font-medium text-white">{name}</p>
                                        <p className="text-[10px] text-zinc-500">
                                            {mode === "group" ? `${item.members?.length || 0} members` : item.friend.email}
                                        </p>
                                    </div>
                                </div>
                                {mode === "friends" && (
                                    <div className={`w-5 h-5 rounded-full border flex items-center justify-center transition-all ${isSelected ? "bg-amber-500 border-amber-500" : "border-zinc-700"}`}>
                                        {isSelected && <CheckCircle className="w-3 h-3 text-white" />}
                                    </div>
                                )}
                                {mode === "group" && <ChevronRight className="w-4 h-4 text-zinc-600 group-hover:text-indigo-400 group-hover:translate-x-0.5 transition-all" />}
                            </motion.button>
                        );
                    })
                ) : (
                    <div className="flex flex-col items-center py-8 text-center">
                        <div className="w-12 h-12 bg-zinc-800 rounded-full flex items-center justify-center mb-3">
                            {mode === "group" ? <Users className="w-6 h-6 text-zinc-600" /> : <Wallet className="w-6 h-6 text-zinc-600" />}
                        </div>
                        <p className="text-zinc-400 text-sm font-medium">
                            {searchQuery ? "No matching results" : `No ${mode}s yet`}
                        </p>
                        <p className="text-zinc-600 text-xs mt-1">
                            {searchQuery ? "Try a different search" : `You haven't added any ${mode}s yet`}
                        </p>
                    </div>
                )}
            </div>

            {mode === "friends" && selectedFriends.length > 0 && (
                <motion.button
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    onClick={() => setIsFriendsFormOpen(true)}
                    className="w-full bg-amber-500 hover:bg-amber-400 text-white font-bold py-3.5 rounded-2xl transition-all shadow-xl shadow-amber-500/20 flex items-center justify-center gap-2 mt-2"
                >
                    <Sparkles className="w-4 h-4" />
                    Continue with {selectedFriends.length} friend{selectedFriends.length > 1 ? 's' : ''}
                </motion.button>
            )}

            <div className="h-px bg-white/5 my-2" />

            <button
                onClick={() => setMode("personal")}
                className="text-[10px] text-zinc-500 hover:text-white font-bold uppercase transition-colors text-center py-2"
            >
                Cancel and go back
            </button>
        </motion.div>
    );
};
