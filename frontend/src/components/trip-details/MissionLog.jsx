import React from "react";
import { motion } from "framer-motion";
import { Plus } from "lucide-react";

/**
 * Renders the mission log section header with Add Expense button.
 */
const MissionLog = ({ onAddExpenseClick, hasActiveFilters }) => {
  return (
    <motion.div
      initial={{ opacity: 0, x: 30 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.5, ease: "easeOut", delay: 0.45 }}
      className="lg:col-span-8"
    >
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-bold text-white flex items-center gap-2">
          Mission Log
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
        </h2>
        <button
          onClick={onAddExpenseClick}
          disabled={hasActiveFilters}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold shadow-lg transition-all active:scale-95 ${
            hasActiveFilters
              ? "bg-zinc-700/50 cursor-not-allowed"
              : "bg-indigo-600 hover:bg-indigo-500 text-white"
          }`}
        >
          <Plus className="w-4 h-4" />
          Add Expense
        </button>
      </div>
    </motion.div>
  );
};

export default MissionLog;