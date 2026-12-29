/* eslint-disable react/prop-types */
import { Link } from "react-router-dom";
import { UserPlus, Users, ScanLine } from "lucide-react";
import { guardOfflineAction } from "../utils/offlineGuard";

const QuickActions = ({ onQuickExpenseClick }) => {
  return (
    <div className="w-full mb-2 flex items-center justify-between gap-2">
      {/* Action 1: Add Friend (left) */}
      <Link
        to="/add-friend"
        onClick={(event) => {
          guardOfflineAction(event);
        }}
        aria-disabled={typeof navigator !== "undefined" && !navigator.onLine}
        className="flex-1 bg-zinc-900/30 backdrop-blur-sm border border-white/5 rounded-2xl flex items-center justify-center gap-2 py-2 px-2 sm:px-4 hover:bg-white/5 transition-all text-zinc-400 hover:text-white group shadow-lg"
      >
        <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-emerald-500/10 flex items-center justify-center text-emerald-400 group-hover:bg-emerald-500 group-hover:text-white transition-all duration-300">
          <UserPlus className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
        </div>
        <span className="text-[10px] sm:text-xs font-medium">+Friend</span>
      </Link>

      {/* Action 2: Large Circular Scanner Button (center) - opens UPI screenshot expense popup */}
      <button
        onClick={(event) => {
          if (guardOfflineAction(event)) onQuickExpenseClick();
        }}
        aria-label="Scan UPI screenshot"
        className="flex items-center justify-center transition-all group"
      >
        <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-indigo-600 flex items-center justify-center text-white shadow-lg shadow-indigo-600/30 group-hover:bg-indigo-500 group-hover:shadow-indigo-500/40 group-hover:scale-105 transition-all duration-300">
          <ScanLine className="w-7 h-7 sm:w-8 sm:h-8" />
        </div>
      </button>

      {/* Action 3: New Group (right) */}
      <Link
        to="/addTrip"
        onClick={(event) => {
          guardOfflineAction(event);
        }}
        aria-disabled={typeof navigator !== "undefined" && !navigator.onLine}
        className="flex-1 bg-zinc-900/30 backdrop-blur-sm border border-white/5 rounded-2xl flex items-center justify-center gap-2 py-2 px-2 sm:px-4 hover:bg-white/5 transition-all text-zinc-400 hover:text-white group shadow-lg"
      >
        <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-purple-500/10 flex items-center justify-center text-purple-400 group-hover:bg-purple-500 group-hover:text-white transition-all duration-300">
          <Users className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
        </div>
        <span className="text-[10px] sm:text-xs font-medium">+Group</span>
      </Link>
    </div>
  );
};

export default QuickActions;
