import { AnimatePresence } from "framer-motion";
import { motion } from "framer-motion";

export const DeleteSuccessOverlay = ({ deleteSuccessOverlay, setDeleteSuccessOverlay }) => {
  if (!deleteSuccessOverlay) return null;

  return (
    <AnimatePresence>
      <motion.div
        className="fixed inset-0 z-[200] flex flex-col items-center justify-center bg-zinc-950/90 backdrop-blur-md"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.25 }}
        onClick={() => setDeleteSuccessOverlay(null)}
      >
        {/* Glow ring */}
        <motion.div
          className="absolute w-44 h-44 rounded-full blur-3xl bg-emerald-500/20"
          initial={{ scale: 0 }}
          animate={{ scale: 2.5, opacity: 0 }}
          transition={{ duration: 1.2, ease: "easeOut" }}
        />

        {/* Checkmark circle */}
        <motion.div
          className="relative w-24 h-24 rounded-full border-2 border-emerald-500 flex items-center justify-center mb-5"
          initial={{ scale: 0, rotate: -60 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{
            type: "spring",
            stiffness: 200,
            damping: 14,
            delay: 0.1,
          }}
        >
          <motion.div
            className="absolute inset-0 rounded-full bg-emerald-600/20"
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.3, duration: 0.3 }}
          />
          <svg
            className="w-12 h-12 text-emerald-400 z-10"
            viewBox="0 0 24 24"
            fill="none"
          >
            <motion.path
              d="M5 13l4 4L19 7"
              stroke="currentColor"
              strokeWidth={2.5}
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ delay: 0.4, duration: 0.5, ease: "easeOut" }}
            />
          </svg>
        </motion.div>

        <motion.p
          className="text-2xl font-bold text-white mb-1"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5, duration: 0.35 }}
        >
          Transaction Deleted!
        </motion.p>
        <motion.p
          className="text-sm text-zinc-400 mb-2"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6, duration: 0.3 }}
        >
          Successfully deleted and balance updated
        </motion.p>
        <motion.p
          className="text-xs text-zinc-600 mt-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.8 }}
        >
          Tap anywhere to dismiss
        </motion.p>
      </motion.div>
    </AnimatePresence>
  );
};