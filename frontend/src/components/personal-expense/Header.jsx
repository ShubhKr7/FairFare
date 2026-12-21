import { Link } from "react-router-dom";
import { motion } from "framer-motion";

/**
 * Page header: back button, linked user avatar + name, and record count.
 *
 * Props: { navigate, storedUser, totalCount }
 */
export const Header = ({ navigate, storedUser, totalCount }) => {
  return (
    <motion.div
      initial={{ opacity: 0, x: -30 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className="relative z-20 bg-zinc-900/80 backdrop-blur-xl border-b border-white/5 shadow-lg shadow-black/20"
    >
      <div className="max-w-3xl mx-auto px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <button
            onClick={() => navigate(-1)}
            className="p-1.5 rounded-full hover:bg-white/10 text-zinc-400 hover:text-white transition-colors"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-5 w-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M15 19l-7-7 7-7"
              />
            </svg>
          </button>

          <Link
            to={`/public-profile/${storedUser?._id}`}
            className="flex items-center gap-2 group"
          >
            <div className="w-10 h-10 rounded-xl bg-zinc-800 border border-indigo-500/30 overflow-hidden relative shadow-inner ring-2 ring-indigo-500/20">
              {storedUser?.profilePhotoUrl ? (
                <img
                  src={storedUser.profilePhotoUrl}
                  alt="User"
                  className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-indigo-400 font-bold">
                  {storedUser?.username?.charAt(0).toUpperCase()}
                </div>
              )}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-bold text-white leading-none mb-2 mt-2 group-hover:text-indigo-300 transition-colors truncate">
                  {storedUser?.username}
                </h2>
                <span className="text-[10px] font-bold text-indigo-400 bg-indigo-500/10 border border-indigo-500/20 px-1.5 py-0.5 rounded-full mb-0.5">
                  YOU
                </span>
              </div>
              <div className="flex items-center mt-0 overflow-hidden">
                <span className="text-[10px] font-mono text-zinc-500 whitespace-nowrap">
                  Personal Ledger
                </span>
              </div>
            </div>
          </Link>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-zinc-500 bg-zinc-800 px-3 py-1.5 rounded-xl border border-white/5 font-mono">
            {totalCount} RECORDS
          </span>
        </div>
      </div>
    </motion.div>
  );
};

export default Header;
