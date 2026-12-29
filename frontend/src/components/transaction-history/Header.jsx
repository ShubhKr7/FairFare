import { Link } from "react-router-dom";
import { FaBell, FaShareAlt } from "react-icons/fa";
import { MoreVertical, Pencil, Image as ImageIcon, Trash2, Forward, X, Bell, CheckCircle, Filter } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useState, useRef, useEffect } from "react";
import Cookies from "js-cookie";

/**
 * Header component - renders the transaction history control panel
 * and the expense action menu (share/delete for non-group, edit/delete for group)
 */
export const Header = ({
  friendName,
  loading,
  getActivityText,
  confirmSendReminder,
  confirmSettle,
  openTxMenu,
  setOpenMenuTxId,
  setViewTx,
  setDeleteConfirm,
  handleShareTransaction,
  storedUser,
  userId,
  handleEditGroupExpense,
  handleDeleteGroupExpense,
  handleShareTransactionLocal,
  handleDeleteLocal,
  openMenuTxId,
  menuOpenUp,
  isMobile,
  navigate,
  onOpenFilters,
  onCloseFilters,
}) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuButtonRef = useRef(null);
  const menuRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target) &&
          menuButtonRef.current && !menuButtonRef.current.contains(event.target)) {
        setIsMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleMenuAction = (action) => {
    setIsMenuOpen(false);
    if (action === "reminder") confirmSendReminder();
    else if (action === "settle") confirmSettle();
    else if (action === "filter") onOpenFilters?.();
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: -30 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className="relative z-20 bg-zinc-900/80 backdrop-blur-xl border-b border-white/5 shadow-lg shadow-black/20"
    >
      <div className="max-w-3xl mx-auto px-3 py-2 flex items-center justify-between">

        {/* LEFT */}
        <div className="flex items-center gap-1.5">

          <button
            onClick={() => navigate(isMobile ? "/friends" : "/dashboard")}
            className="p-1 rounded-full hover:bg-white/10 text-zinc-400 hover:text-white transition-colors"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-4 w-4"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
          </button>

          <Link
            to={`/public-profile/${friendName._id}`}
            className="flex items-center gap-1.5 group"
          >
            <div className="w-8 h-8 rounded-lg bg-zinc-800 border border-white/10 overflow-hidden shadow-inner">
              {friendName?.profilePhotoUrl ? (
                <img
                  src={friendName.profilePhotoUrl}
                  alt="User"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-indigo-400 text-xs font-bold">
                  {friendName.username?.charAt(0).toUpperCase()}
                </div>
              )}
            </div>
            <div className="flex-1 min-w-0">
              <h2 className="text-xs font-semibold text-white leading-tight mb-0.5 truncate group-hover:text-indigo-300">
                {friendName.username}
              </h2>

              <div className="flex items-center overflow-hidden">
                {loading ? (
                  <div className="flex items-center gap-1 py-0.5">
                    <div className="w-1 h-1 bg-indigo-500 rounded-full animate-pulse"></div>
                    <span className="text-[9px] font-mono text-indigo-400/70 animate-pulse tracking-tight">
                      SYNCING...
                    </span>
                  </div>
                ) : (
                  <span
                    className={`text-[9px] font-mono whitespace-nowrap ${getActivityText() === "Active"
                        ? "text-emerald-400 font-semibold"
                        : "text-zinc-500"
                      }`}
                  >
                    {getActivityText()}
                  </span>
                )}
              </div>
            </div>
          </Link>
        </div>

        {/* RIGHT - Three dot menu */}
        <div className="flex items-center gap-1.5">
          <div ref={menuRef} className="relative">
            <button
              ref={menuButtonRef}
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className="p-2 rounded-lg bg-zinc-800/50 hover:bg-white/10 text-zinc-400 hover:text-white border border-white/10 transition-all"
              title="More options"
              aria-label="More options"
              aria-expanded={isMenuOpen}
            >
              <MoreVertical className="h-5 w-5" />
            </button>

            {isMenuOpen && (
              <motion.div
                initial={{ opacity: 0, y: -10, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -10, scale: 0.95 }}
                transition={{ duration: 0.15, ease: "easeOut" }}
                className="absolute right-0 top-full mt-2 w-48 rounded-xl bg-zinc-900 border border-white/10 shadow-2xl shadow-black/60 py-1 z-50"
              >
                <button
                  onClick={() => handleMenuAction("filter")}
                  className="w-full flex items-center gap-2 px-3 py-2 text-sm text-zinc-300 hover:bg-white/5 hover:text-white transition-colors"
                >
                  <Filter className="h-4 w-4 text-zinc-400" />
                  <span>Filter</span>
                </button>
                <button
                  onClick={() => handleMenuAction("reminder")}
                  className="w-full flex items-center gap-2 px-3 py-2 text-sm text-zinc-300 hover:bg-white/5 hover:text-white transition-colors"
                >
                  <Bell className="h-4 w-4 text-zinc-400" />
                  <span>Send Reminder</span>
                </button>
                <button
                  onClick={() => handleMenuAction("settle")}
                  disabled={loading}
                  className="w-full flex items-center gap-2 px-3 py-2 text-sm text-zinc-300 hover:bg-white/5 hover:text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <CheckCircle className="h-4 w-4 text-zinc-400" />
                  <span>Settle Up</span>
                </button>
              </motion.div>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
};