import { motion } from "framer-motion";
import { Crown } from "lucide-react";

const ProfileCard = ({ children }) => {
  return (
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
          className="relative h-32 md:h-40 bg-gradient-to-br from-slate-800 via-slate-900 to-black overflow-hidden group"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.6, delay: 0.1 }}
        >
          <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-10"></div>

          {/* Subtle Industrial Gradient instead of Gold */}
          <div className="absolute inset-0 bg-gradient-to-br from-zinc-800/50 to-transparent"></div>

          {/* Status Badge in Corner */}
          <motion.div
            className="absolute top-4 md:top-6 right-4 md:right-8 flex items-center gap-2 px-3 py-1.5 rounded-full bg-amber-500/10 border border-amber-500/20 backdrop-blur-md"
            initial={{ opacity: 0, scale: 0.8, x: 20 }}
            animate={{ opacity: 1, scale: 1, x: 0 }}
            transition={{ delay: 0.4, type: "spring", stiffness: 200, damping: 18 }}
          >
            <Crown className="w-3.5 h-3.5 text-amber-400 fill-amber-400/20" />
            <span className="text-[10px] font-bold tracking-widest text-amber-300 uppercase">
              Premium Member
            </span>
          </motion.div>
        </motion.div>

        <div className="px-6 sm:px-10 pb-8">
          {/* --- HEADER TEXT --- */}
          <motion.div
            className="text-center mb-10"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.35, duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          >
            <h2 className="text-2xl md:text-3xl font-bold text-white tracking-tight mb-2">
              {children}
            </h2>
            <p className="text-zinc-500 text-sm flex items-center justify-center gap-2">
              Manage your personal identity and preferences
            </p>
          </motion.div>
        </div>
      </div>
    </motion.div>
  );
};

export default ProfileCard;