import { motion } from "framer-motion";

// Animated card wrapper for the settings page (banner + padded body).
const SettingsCard = ({ children }) => (
  <motion.div
    initial={{ opacity: 0, rotateX: 8 }}
    animate={{ opacity: 1, rotateX: 0 }}
    transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
    style={{ perspective: 800 }}
    className="relative pt-4 md:pt-6 px-4 md:px-6 z-10 w-full max-w-2xl"
  >
    <div className="bg-zinc-900/40 backdrop-blur-2xl rounded-[2.5rem] shadow-2xl border border-white/5 overflow-hidden relative">
      {/* --- BANNER --- */}
      <motion.div
        className="relative h-28 md:h-36 bg-gradient-to-br from-slate-800 via-slate-900 to-black overflow-hidden"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.6, delay: 0.1 }}
      >
        <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-10"></div>
        <div className="absolute inset-0 bg-gradient-to-br from-zinc-800/50 to-transparent"></div>
      </motion.div>

      <div className="px-6 sm:px-10 pb-8">{children}</div>
    </div>
  </motion.div>
);

export default SettingsCard;
