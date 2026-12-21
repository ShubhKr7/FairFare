import { motion } from "framer-motion";
import { ArrowLeft } from "lucide-react";

/**
 * The back button + title header for the Edit Transaction page.
 *
 * Props: { navigate }
 */
export const Header = ({ navigate }) => {
  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      className="flex items-center gap-4 mb-10"
    >
      <button
        onClick={() => navigate(-1)}
        className="group p-3 rounded-full bg-zinc-900/50 border border-white/10 hover:border-indigo-500/50 hover:bg-indigo-500/10 transition-all duration-300 backdrop-blur-md shadow-lg"
      >
        <ArrowLeft className="w-5 h-5 text-zinc-400 group-hover:text-indigo-400 transition-colors" />
      </button>
      <div>
        <h1 className="text-xl font-bold text-white tracking-tight uppercase">
          Edit Transaction
        </h1>
        <p className="text-[10px] text-zinc-500 font-mono tracking-widest uppercase mt-1">
          Personal Record
        </p>
      </div>
    </motion.div>
  );
};

export default Header;
