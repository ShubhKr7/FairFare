import { X } from "lucide-react";

/**
 * Split summary card shown in friends mode when friends are selected:
 * the splitter chips (with "You"), the add-friend button and the
 * equally/unequally split toggle.
 */
export const SplitDetails = ({
    mode,
    amount,
    selectedFriends,
    friends,
    splitMode,
    setSplitMode,
    includeMe,
    setIncludeMe,
    setSelectedFriends,
    setIsFriendsFormOpen,
}) => {
    if (mode !== "friends" || selectedFriends.length === 0) return null;

    return (
        <div className="flex flex-col gap-3 p-4 bg-zinc-950/50 rounded-2xl border border-white/5">
            <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between">
                    <h4 className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">Splitting With</h4>
                    <button
                        type="button"
                        onClick={() => setIncludeMe(!includeMe)}
                        className={`px-2 py-1 rounded-md text-[9px] font-bold uppercase transition-all border ${includeMe ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' : 'bg-zinc-800 border-white/5 text-zinc-500'}`}
                    >
                        {includeMe ? "Including You" : "Excluding You"}
                    </button>
                </div>
                <div className="flex flex-wrap gap-2 items-center">
                    {/* Me in the split list */}
                    {includeMe && (
                        <div className="px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-200 text-xs font-medium flex items-center gap-2 shadow-sm shadow-emerald-500/5">
                            <span>You</span>
                            {splitMode === "equally" && amount && (
                                <span className="text-[10px] text-emerald-500/80 font-bold">₹{(Number(amount) / (selectedFriends.length + 1)).toFixed(2)}</span>
                            )}
                            <button
                                onClick={(e) => {
                                    e.stopPropagation();
                                    setIncludeMe(false);
                                }}
                                className="hover:text-emerald-100 p-0.5 rounded-md hover:bg-emerald-500/20"
                            >
                                <X className="w-3 h-3" />
                            </button>
                        </div>
                    )}

                    {selectedFriends.map(id => {
                        const friendObj = friends.find(f => f.friend?._id === id);
                        const totalSplitters = selectedFriends.length + (includeMe ? 1 : 0);
                        const share = amount ? (Number(amount) / totalSplitters).toFixed(2) : "0";
                        return (
                            <div key={id} className="px-2 py-1.5 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-200 text-xs font-medium flex items-center gap-2 transition-all hover:bg-amber-500/15">
                                <div className="w-5 h-5 rounded-full overflow-hidden bg-amber-500/20 border border-amber-500/30 flex-shrink-0">
                                    {friendObj?.friend?.profilePhotoUrl ? (
                                        <img src={friendObj.friend.profilePhotoUrl} alt="" className="w-full h-full object-cover" />
                                    ) : (
                                        <div className="w-full h-full flex items-center justify-center text-[8px] font-bold text-amber-400">
                                            {friendObj?.friend?.username?.[0]?.toUpperCase()}
                                        </div>
                                    )}
                                </div>
                                <span className="truncate max-w-[80px]">{friendObj?.friend?.username}</span>
                                {splitMode === "equally" && amount && (
                                    <span className="text-[10px] text-amber-500/80 font-bold">₹{share}</span>
                                )}
                                <button
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        setSelectedFriends(prev => prev.filter(fid => fid !== id));
                                    }}
                                    className="hover:text-amber-100 p-0.5 rounded-md hover:bg-amber-500/20"
                                >
                                    <X className="w-3 h-3" />
                                </button>
                            </div>
                        );
                    })}

                    {/* Add friend button */}
                    <button
                        type="button"
                        onClick={() => setIsFriendsFormOpen(false)}
                        className="w-7 h-7 rounded-full bg-zinc-800 border border-dashed border-white/10 flex items-center justify-center text-zinc-500 hover:text-amber-400 hover:border-amber-400/50 hover:bg-amber-500/5 transition-all group"
                    >
                        <span className="text-lg font-light leading-none group-active:scale-95 transition-transform">+</span>
                    </button>
                </div>
            </div>

            <div className="h-px bg-white/5 my-1" />

            <div className="flex gap-2">
                <button
                    onClick={() => setSplitMode("equally")}
                    className={`flex-1 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all ${splitMode === "equally" ? "bg-amber-500 text-white shadow-lg shadow-amber-500/20" : "bg-white/5 text-zinc-500"}`}
                >
                    Equally
                </button>
                <button
                    onClick={() => setSplitMode("unequally")}
                    className={`flex-1 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all ${splitMode === "unequally" ? "bg-amber-500 text-white shadow-lg shadow-amber-500/20" : "bg-white/5 text-zinc-500"}`}
                >
                    Unequally
                </button>
            </div>
        </div>
    );
};
