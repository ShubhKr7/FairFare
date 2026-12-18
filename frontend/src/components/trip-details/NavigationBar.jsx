import React from "react";
import { motion } from "framer-motion";
import { ArrowLeft } from "lucide-react";

/**
 * Renders the navigation bar with Back button and action buttons.
 */
const NavigationBar = ({ handleBackClick, showArchiveConfirmation, setShowArchiveConfirmation, isArchived, showLeaveConfirmation, setShowLeaveConfirmation }) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: "easeOut" }}
      className="flex justify-between items-center mb-8"
    >
      <button
        onClick={handleBackClick}
        className="group flex items-center gap-2 px-4 py-2 rounded-full bg-zinc-900/50 border border-white/10 hover:bg-white/10 hover:border-white/20 transition-all backdrop-blur-md"
      >
        <ArrowLeft className="w-4 h-4 text-zinc-400 group-hover:text-white transition-colors" />
        <span className="text-sm font-medium text-zinc-400 group-hover:text-white transition-colors">
          Back
        </span>
      </button>

      <div className="flex items-center gap-2">
        <button
          onClick={() => setShowArchiveConfirmation(true)}
          className={`text-xs font-medium px-3 py-1.5 rounded-lg transition-colors uppercase tracking-wider border border-transparent ${isArchived
            ? "text-emerald-500 hover:text-emerald-400 hover:bg-emerald-500/10 hover:border-emerald-500/20"
            : "text-amber-500 hover:text-amber-400 hover:bg-amber-500/10 hover:border-amber-500/20"
          }`}
        >
          {isArchived ? "Unarchive" : "Archive"}
        </button>
        <button
          onClick={() => setShowLeaveConfirmation(true)}
          className="text-xs font-bold text-red-500 hover:text-red-400 px-3 py-1.5 rounded-lg hover:bg-red-500/10 transition-colors uppercase tracking-wider border border-transparent hover:border-red-500/20"
        >
          Leave Group
        </button>
      </div>
    </motion.div>
  );
};

export default NavigationBar;