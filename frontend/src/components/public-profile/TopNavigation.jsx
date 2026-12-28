import { motion } from "framer-motion";
import { ArrowLeft, Share2 } from "lucide-react";

const TopNavigation = ({ onBackClick, onShareClick }) => (
  <motion.div
    className="absolute top-0 left-0 w-full p-6 flex justify-between items-center z-10"
    initial={{ opacity: 0, y: -20 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
  >
    <motion.button
      onClick={onBackClick}
      className="flex items-center gap-2 px-4 py-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-900 transition-all text-sm font-medium"
      whileTap={{ scale: 0.93 }}
      whileHover={{ x: -3 }}
    >
      <ArrowLeft className="w-4 h-4" />
      <span>Back</span>
    </motion.button>

    <motion.button
      onClick={onShareClick}
      className="p-2.5 rounded-lg text-slate-400 hover:text-indigo-400 hover:bg-slate-900 border border-transparent hover:border-slate-800 transition-all"
      whileTap={{ scale: 0.9, rotate: -15 }}
      whileHover={{ scale: 1.1 }}
    >
      <Share2 className="w-5 h-5" />
    </motion.button>
  </motion.div>
);

export default TopNavigation;
