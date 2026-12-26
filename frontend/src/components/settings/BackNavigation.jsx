import { motion } from "framer-motion";
import { ArrowLeft } from "lucide-react";

// --- BACK NAVIGATION ---
const BackNavigation = ({ navigate }) => (
  <motion.button
    aria-label="Go back"
    onClick={() => navigate(-1)}
    className="fixed top-6 left-6 z-50 group"
    initial={{ opacity: 0, x: -20 }}
    animate={{ opacity: 1, x: 0 }}
    transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
    whileTap={{ scale: 0.9 }}
    whileHover={{ scale: 1.05 }}
  >
    <span className="sr-only">Go back</span>
    <div className="relative p-3 rounded-full bg-zinc-900/50 backdrop-blur-md border border-white/10 shadow-xl hover:border-indigo-500/50 hover:bg-indigo-500/10 transition-all duration-300">
      <ArrowLeft className="h-5 w-5 text-zinc-400 group-hover:text-indigo-400 transition-colors" />
    </div>
  </motion.button>
);

export default BackNavigation;
