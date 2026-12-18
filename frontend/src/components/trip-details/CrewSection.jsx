import React from "react";
import { motion } from "framer-motion";
import { Users, Search } from "lucide-react";

/**
 * Renders the left column with Crew button and Filter button.
 */
const CrewSection = ({ members, showCrewPopup, setShowCrewPopup, filterRef }) => {
  return (
    <motion.div
      initial={{ opacity: 0, x: -30 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.5, ease: "easeOut", delay: 0.3 }}
      className="lg:col-span-4 flex items-start gap-2"
    >
      {/* The Crew Button */}
      <button
        onClick={() => setShowCrewPopup(true)}
        className="group flex items-center justify-center gap-3 w-12 h-12 sm:w-auto sm:h-auto sm:px-6 sm:py-3.5 rounded-full sm:rounded-2xl bg-zinc-900/40 border border-white/5 hover:bg-white/10 hover:border-indigo-500/30 transition-all backdrop-blur-md shadow-xl hover:shadow-indigo-500/10 active:scale-95"
        title="View Crew Members"
      >
        <Users className="w-5 h-5 text-indigo-400 group-hover:text-indigo-300 transition-colors" />
        <span className="hidden sm:block text-sm font-bold text-zinc-300 group-hover:text-white uppercase tracking-wider">
          The Crew
        </span>
        <span className="hidden sm:flex items-center justify-center text-[10px] bg-zinc-800 text-zinc-400 px-2 py-0.5 rounded-full border border-white/5 ml-1">
          {members.length}
        </span>
      </button>

      {/* Filter Button */}
      <button
        onClick={() => filterRef.current?.open()}
        className="group flex items-center justify-center gap-3 w-12 h-12 sm:w-auto sm:h-auto sm:px-6 sm:py-3.5 rounded-full sm:rounded-2xl bg-zinc-900/40 border border-white/5 hover:bg-white/10 hover:border-indigo-500/30 transition-all backdrop-blur-md shadow-xl hover:shadow-indigo-500/10 active:scale-95"
        title="Filter Expenses"
      >
        <Search className="w-5 h-5 text-indigo-400 group-hover:text-indigo-300 transition-colors" />
        <span className="hidden sm:block text-sm font-bold text-zinc-300 group-hover:text-white uppercase tracking-wider">
          Filter
        </span>
      </button>
    </motion.div>
  );
};

export default CrewSection;