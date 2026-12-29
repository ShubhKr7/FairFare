import { Link } from "react-router-dom";
import { motion } from "framer-motion";

/**
 * Search input + "add friend" button with the pending-requests badge.
 */
const SearchBar = ({ searchQuery, setSearchQuery, user }) => (
  <motion.div
    initial={{ opacity: 0, scaleX: 0.7 }}
    animate={{ opacity: 1, scaleX: 1 }}
    transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1], delay: 0.15 }}
    className="flex items-center gap-3 mb-6 bg-zinc-900/50 p-1.5 rounded-2xl border border-white/5 backdrop-blur-md"
  >
    <div className="flex-1 flex items-center px-3">
      <svg
        className="w-4 h-4 text-zinc-500 mr-2"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
        />
      </svg>
      <input
        type="text"
        value={searchQuery}
        onChange={(e) => setSearchQuery(e.target.value)}
        placeholder="Search friend..."
        className="w-full bg-transparent text-white text-sm placeholder-zinc-500 focus:outline-none"
      />
    </div>
    <Link to="/add-friend" className="relative group">
      <button
        type="button"
        className="w-9 h-9 md:w-8 md:h-8 rounded-full bg-indigo-600 hover:bg-indigo-500 text-white flex items-center justify-center transition-all shadow-lg shadow-indigo-500/20 hover:scale-105 active:scale-95"
        title="Add New Friend"
      >
        {/* Notification Badge */}
        {user?.requests > 0 && (
          <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white ring-2 ring-zinc-900 z-10 animate-pulse">
            {user?.requests}
          </span>
        )}
        <svg
          xmlns="http://www.w3.org/2000/svg"
          className="h-5 w-5 md:h-4 md:w-4"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2.5}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M12 4v16m8-8H4"
          />
        </svg>
      </button>
    </Link>
  </motion.div>
);

export default SearchBar;
