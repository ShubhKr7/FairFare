import { motion, AnimatePresence } from "framer-motion";

/**
 * The "Transmission Failed" error overlay shown when a save fails.
 *
 * Props: { errorOverlay, setErrorOverlay }
 */
export const ErrorOverlay = ({ errorOverlay, setErrorOverlay }) => {
  return (
    <AnimatePresence>
      {errorOverlay && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-black/90 backdrop-blur-xl"
        >
          <motion.div
            initial={{ scale: 0, rotate: 45 }}
            animate={{ scale: 1, rotate: 0 }}
            className="w-20 h-20 rounded-full border-2 border-red-500 flex items-center justify-center mb-6 relative"
          >
            <motion.div
              className="absolute inset-0 rounded-full bg-red-500/10"
              animate={{ scale: [1, 1.2, 1] }}
              transition={{ duration: 2, repeat: Infinity }}
            />
            <svg className="w-10 h-10 text-red-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <line x1="18" y1="6" x2="6" y2="18" strokeLinecap="round" />
              <line x1="6" y1="6" x2="18" y2="18" strokeLinecap="round" />
            </svg>
          </motion.div>

          <h3 className="text-xl font-bold text-white mb-2 uppercase tracking-tight">
            Transmission Failed
          </h3>
          <p className="text-zinc-500 text-sm mb-8 max-w-xs text-center px-4 font-medium italic">
            "{errorOverlay}"
          </p>

          <button
            onClick={() => setErrorOverlay(null)}
            className="px-6 py-2.5 bg-zinc-900 border border-white/10 rounded-xl text-xs font-bold uppercase tracking-widest text-zinc-400 hover:text-white hover:border-white/20 transition-all"
          >
            Resume Protocol
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default ErrorOverlay;
