import { motion, AnimatePresence } from "framer-motion";
import { Trash2 } from "lucide-react";

/**
 * Delete celebration / error overlay.
 * Success branch: red pulsing ring + "Entry Purged 💀".
 * Error branch:   warning icon + message + Dismiss button.
 *
 * Props: { deleteOverlay, setDeleteOverlay }
 */
export const DeleteOverlay = ({ deleteOverlay, setDeleteOverlay }) => {
  if (!deleteOverlay) return null;

  return (
    <AnimatePresence>
      {deleteOverlay && (
        <motion.div
          className="fixed inset-0 z-[200] flex flex-col items-center justify-center bg-zinc-950/90 backdrop-blur-xl"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => setDeleteOverlay(null)}
        >
          {deleteOverlay.status === "success" ? (
            <>
              <motion.div
                className="w-24 h-24 rounded-full border-2 border-red-500/50 flex items-center justify-center mb-6 relative"
                initial={{ scale: 0, rotate: -45 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ type: "spring", damping: 12 }}
              >
                <motion.div
                  className="absolute inset-0 rounded-full bg-red-600/20"
                  animate={{
                    scale: [1, 1.4, 1],
                    opacity: [0.5, 0, 0.5],
                  }}
                  transition={{ duration: 1.5, repeat: Infinity }}
                />
                <Trash2 className="w-10 h-10 text-red-500 z-10" />
              </motion.div>
              <motion.h3
                className="text-2xl font-black text-white uppercase tracking-tighter"
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.1 }}
              >
                Entry Purged 💀
              </motion.h3>
              <motion.p
                className="text-[10px] text-zinc-500 font-mono tracking-[0.3em] uppercase mt-2"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.2 }}
              >
                Ledger data erased
              </motion.p>
            </>
          ) : (
            <>
              <motion.div
                className="w-20 h-20 rounded-full border-2 border-zinc-700 flex items-center justify-center mb-6"
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
              >
                <div className="w-10 h-10 bg-zinc-800 rounded-full flex items-center justify-center">
                  <span className="text-2xl">⚠️</span>
                </div>
              </motion.div>
              <h3 className="text-xl font-bold text-white uppercase italic">
                {deleteOverlay.message || "Action Failed"}
              </h3>
              <p className="text-zinc-500 text-xs mt-2 font-medium">
                Transmission aborted
              </p>
              <button
                onClick={() => setDeleteOverlay(null)}
                className="mt-8 px-6 py-2 bg-zinc-900 border border-white/10 rounded-xl text-[10px] font-bold uppercase tracking-widest text-zinc-400 hover:text-white transition-all shadow-lg active:scale-95"
              >
                Dismiss
              </button>
            </>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default DeleteOverlay;
