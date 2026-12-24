import { Wand2, Loader2, Mic, MicOff } from "lucide-react";
import { motion } from "framer-motion";

/**
 * AI magic box: mic button, prompt textarea and the "Apply Magic" action.
 */
export const MagicBox = ({
    mode,
    isListening,
    startListening,
    magicPrompt,
    setMagicPrompt,
    handleMagicAdd,
    isMagicLoading,
}) => {
    return (
        <div className="relative">
            <div className={`relative bg-zinc-950 border transition-all duration-300 rounded-2xl p-4 ${isListening ? 'border-red-500/50 shadow-[0_0_20px_rgba(239,68,68,0.1)]' : 'border-white/10'}`}>
                {isListening && (
                    <div className="absolute top-0 left-0 right-0 h-1 bg-red-500/20 blur-sm overflow-hidden rounded-t-2xl">
                        <div className="h-full bg-red-500 w-1/3 animate-[shimmer_1.5s_infinite]" />
                    </div>
                )}
                <div className="flex items-start gap-4">
                    <motion.button
                        type="button"
                        onClick={startListening}
                        className={`w-12 h-12 rounded-full flex items-center justify-center transition-all shadow-xl flex-shrink-0 ${isListening
                            ? "bg-red-500 text-white animate-pulse"
                            : mode === "friends" ? "bg-amber-500 text-white hover:bg-amber-400" : "bg-emerald-500 text-white hover:bg-emerald-400"
                            }`}
                        whileTap={{ scale: 0.9 }}
                    >
                        {isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
                    </motion.button>
                    <div className="flex-1 min-w-0">
                        <textarea
                            value={magicPrompt}
                            onChange={(e) => setMagicPrompt(e.target.value)}
                            placeholder={isListening ? "I'm listening..." : mode === "friends" ? "Split 500 with Alice and Bob for Pizza..." : magicPrompt ? "Tell me what you spent on, e.g.\n'Coffee 150' or 'Groceries 500'" : ""}
                            rows={2}
                            className="w-full bg-transparent border-none text-white text-base focus:outline-none placeholder:text-zinc-600 resize-none py-1 scrollbar-hide"
                            onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && (e.preventDefault(), handleMagicAdd())}
                        />
                    </div>
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-white/5 pt-3">
                    <span className="text-[10px] text-zinc-500 font-medium italic">
                        {isMagicLoading ? "AI is thinking..." : isListening ? "Listening closely..." : "Press Enter or Wand to apply"}
                    </span>
                    <motion.button
                        type="button"
                        onClick={() => handleMagicAdd()}
                        disabled={isMagicLoading || (!magicPrompt?.trim() && !isListening)}
                        className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 disabled:opacity-30 text-white text-xs font-bold transition-all flex items-center gap-2"
                        whileTap={{ scale: 0.95 }}
                    >
                        {isMagicLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Wand2 className="w-3.5 h-3.5" />}
                        Apply Magic
                    </motion.button>
                </div>
            </div>
        </div>
    );
};
