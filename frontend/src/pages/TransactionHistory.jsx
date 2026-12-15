import { useParams, useNavigate, Link, useLocation } from "react-router-dom";
import { useEffect } from "react";
import toast from "react-hot-toast";
import { FaArrowDown, FaBell, FaShareAlt } from "react-icons/fa";
import { Forward, Trash2, MoreVertical, Pencil, Image as ImageIcon } from "lucide-react";
import ScreenshotModal from "../components/ScreenshotModal";
import Cookies from "js-cookie";
import api from "../utils/api";
import { motion, AnimatePresence } from "framer-motion";

import { useTransactionStates } from "../hooks/transaction-history/useTransactionStates";

import {
  useTxMenu,
  useScroll,
  useShareTransaction,
  useShareBalance,
  useConfirmPaid,
  useHandlePaid,
  useAppendTransaction,
  useConfirmReceived,
  useHandleReceived,
  useConfirmSendReminder,
  useHandleSendReminder,
  useConfirmSettle,
  useHandleSettleBalance,
  useHandleConfirmYes,
  useHandleConfirmNo,
  useHandleDeleteExpense,
  useHandleEditGroupExpense,
  useHandleDeleteGroupExpense,
  useGetBalanceDisplay,
  useGetActivityText,
} from "../controllers/transaction-history";

const API_BASE = import.meta.env.VITE_API_BASE_URL;
const PAGE_SIZE = 20;

const handleScrollTop = () => {
  window.scrollTo({
    top: 0,
    left: 0,
    behavior: "smooth",
  });
};

const TransactionHistory = () => {
  const { friendId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  // --- STATE (all from custom hooks) ---
  const {
    useTransactions: { transactions, setTransactions, hasMore, setHasMore, loadingMore, setLoadingMore, nextCursor, setNextCursor },
    useFriendState: { friendName, setFriendName, netBalance, setNetBalance },
    useFormState: { amount, setAmount, text, setText },
    useLoadingState: { loading, setLoading },
    useActivityInfoState: { activityInfo, setActivityInfo },
    useModalState: {
      isMobile, setIsMobile,
      isAtBottom, setIsAtBottom,
      storedUser, setStoredUser,
      showConfirm, setShowConfirm,
      showPaidConfirm, setShowPaidConfirm,
      showReceivedConfirm, setShowReceivedConfirm,
      showReminderConfirm, setShowReminderConfirm,
      successOverlay, setSuccessOverlay,
      deleteConfirm, setDeleteConfirm,
      deleteSuccessOverlay, setDeleteSuccessOverlay,
      openMenuTxId, setOpenMenuTxId,
      menuOpenUp, setMenuOpenUp,
      viewTx, setViewTx,
    },
    useRefs: { chatContainerRef, bottomRef },
    useUserId: { userId },
  } = useTransactionStates();

  // --- DATA FETCHING ---

  // Initial fetch
  const fetchData = async (initialUser, silent = false) => {
    try {
      const currentUserId = Cookies.get("id");
      if (!currentUserId) {
        toast.error("User session expired. Please log in again.");
        navigate("/login");
        return;
      }

      let user = initialUser;

      // 1. Sync User Data if needed
      try {
        if (user) {
          const lastUpdatedAtUser = await api.get(
            `${API_BASE}/user/last-updated-at/${currentUserId}`
          );
          if (
            new Date(lastUpdatedAtUser.data.lastUpdatedAt).getTime() !==
            new Date(user.updatedAt).getTime()
          ) {
            const response = await api.get(`${API_BASE}/user/${currentUserId}`);
            if (response.status === 200) {
              user = response.data.user;
              setStoredUser(user);
              localStorage.setItem("user", JSON.stringify(user));
            }
          }
        } else {
          const response = await api.get(`${API_BASE}/user/${currentUserId}`);
          if (response.status === 200) {
            user = response.data.user;
            setStoredUser(user);
            localStorage.setItem("user", JSON.stringify(user));
          }
        }
      } catch (syncErr) {
        console.error("Failed to sync user data:", syncErr);
      }

      if (!user) {
        toast.error("No user data found");
        return;
      }

      // Set basic info from current user data
      const friend = user?.friends?.find((f) => f.friend?._id === friendId);

      if (!friend) {
        if (friendId === currentUserId) return;
        navigate(`/public-profile/${friendId}?from=transactions`, { replace: true });
        return;
      }

      setFriendName(friend?.friend || { username: "Unknown" });
      setNetBalance(friend?.balance || 0);

      // Fetch remote data
      if (!silent) setLoading(true);

      const urlHash = window.location.hash.replace("#", "");
      const usePagination = !urlHash;
      const queryParams = usePagination ? `?limit=${PAGE_SIZE}` : "";
      const txRes = await api.get(`${API_BASE}/expenses/${currentUserId}/${friendId}${queryParams}`);

      // API returns newest-first; reverse for chat-style display
      const sortedTransactions = txRes.data.expenses.sort(
        (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
      );
      setTransactions(sortedTransactions.reverse());

      // Set pagination state
      if (usePagination) {
        setHasMore(txRes.data.hasMore || false);
        setNextCursor(txRes.data.nextCursor || null);
      } else {
        setHasMore(false);
        setNextCursor(null);
      }

      // Extract activity info
      if (txRes.data.lastActive) {
        setActivityInfo({ lastActive: txRes.data.lastActive });
      } else if (txRes.data.updatedAt) {
        setActivityInfo({ updatedAt: txRes.data.updatedAt });
      } else {
        setActivityInfo(null);
      }
    } catch (err) {
      toast.error("Error fetching data!");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // Load more transactions
  const loadMoreTransactions = async () => {
    if (!hasMore || loadingMore || !nextCursor) return;
    setLoadingMore(true);
    try {
      const currentUserId = Cookies.get("id");
      const el = chatContainerRef.current;
      const prevScrollHeight = el ? el.scrollHeight : 0;

      const txRes = await api.get(
        `${API_BASE}/expenses/${currentUserId}/${friendId}?limit=${PAGE_SIZE}&cursor=${nextCursor}`
      );

      const olderTransactions = txRes.data.expenses
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        .reverse();

      setTransactions((prev) => [...olderTransactions, ...prev]);
      setHasMore(txRes.data.hasMore || false);
      setNextCursor(txRes.data.nextCursor || null);

      // Preserve scroll position
      requestAnimationFrame(() => {
        if (el) {
          const newScrollHeight = el.scrollHeight;
          el.scrollTop = newScrollHeight - prevScrollHeight;
        }
      });
    } catch (err) {
      console.error("Error loading more transactions:", err);
    } finally {
      setLoadingMore(false);
    }
  };

  // --- CONTROLLERS ---
  const { openTxMenu, closeTxMenu } = useTxMenu(chatContainerRef, openMenuTxId, setOpenMenuTxId, menuOpenUp, setMenuOpenUp);
  const { handleScroll, scrollToBottom } = useScroll(chatContainerRef, bottomRef, hasMore, loadingMore, loadMoreTransactions, setIsAtBottom);
  const { handleShareTransaction } = useShareTransaction(friendId, userId);
  const { handleShareBalance } = useShareBalance(friendId, userId, netBalance, friendName, storedUser);
  const { appendTransaction } = useAppendTransaction(setTransactions);
  const { confirmPaid } = useConfirmPaid(amount, text, setShowPaidConfirm);
  const { handlePaid } = useHandlePaid(api, storedUser, friendName, userId, amount, text, appendTransaction, setShowPaidConfirm, setLoading, setNetBalance, setSuccessOverlay, setAmount, setText);
  const { confirmReceived } = useConfirmReceived(amount, text, setShowReceivedConfirm);
  const { handleReceived } = useHandleReceived(api, storedUser, friendName, userId, amount, text, appendTransaction, setShowReceivedConfirm, setLoading, setNetBalance, setSuccessOverlay, setAmount, setText);
  const { confirmSendReminder } = useConfirmSendReminder(netBalance, setShowReminderConfirm);
  const { handleSendReminder } = useHandleSendReminder(api, userId, friendId, setShowReminderConfirm, setLoading);
  const { confirmSettle } = useConfirmSettle(setShowConfirm);
  const { handleSettleBalance } = useHandleSettleBalance(api, storedUser, friendName, userId, netBalance, appendTransaction, setLoading, setNetBalance, setSuccessOverlay);
  const { handleConfirmYes } = useHandleConfirmYes(setShowConfirm, handleSettleBalance);
  const { handleConfirmNo } = useHandleConfirmNo(setShowConfirm);
  const { handleDeleteExpense } = useHandleDeleteExpense(api, userId, friendId, netBalance, deleteConfirm, setDeleteConfirm, setNetBalance, setTransactions, setDeleteSuccessOverlay, setLoading);
  const { handleEditGroupExpense } = useHandleEditGroupExpense(navigate, friendId);
  const { handleDeleteGroupExpense } = useHandleDeleteGroupExpense(navigate);
  const { getBalanceDisplay } = useGetBalanceDisplay(friendName);
  const { getActivityText } = useGetActivityText(activityInfo);

  // --- EFFECTS ---

  // Resize effect for mobile detection
  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 640);
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // Mount effect
  useEffect(() => {
    handleScrollTop();
  }, []);

  // Shared-link redirect effect
  useEffect(() => {
    const currentUserId = Cookies.get("id");
    if (currentUserId && friendId === currentUserId) {
      let sharerId = new URLSearchParams(location.search).get("sharer");
      if (!sharerId && location.hash.includes("?")) {
        const hashParams = new URLSearchParams(location.hash.split("?")[1]);
        sharerId = hashParams.get("sharer");
      }
      if (sharerId) {
        const txHash = location.hash.split("?")[0];
        navigate(`/transaction-history/${sharerId}${txHash}`, { replace: true });
        return;
      }
    }
  }, [friendId, location]);

  // Fetch data on mount / friendId change
  useEffect(() => {
    fetchData(storedUser, false);
  }, [friendId]);

  // Deep link hash effect - scroll to specific tx
  useEffect(() => {
    if (!transactions || transactions.length === 0 || loading) return;

    const hash = window.location.hash.replace("#", "");
    if (hash) {
      requestAnimationFrame(() => {
        const target = document.getElementById(`tx-card-${hash}`);
        if (target) {
          target.scrollIntoView({ behavior: "smooth", block: "center" });
          target.style.transition = "box-shadow 0.3s ease";
          target.style.boxShadow = "0 0 0 2px #818cf8, 0 0 20px rgba(129,140,248,0.3)";
          setTimeout(() => {
            target.style.boxShadow = "";
          }, 3000);
        }
      });
    } else {
      requestAnimationFrame(() => {
        scrollToBottom();
        handleScroll();
      });
    }
  }, [transactions, loading]);

  // --- JSX ---

  return (
    <div className="flex flex-col h-screen bg-zinc-950 text-zinc-100 font-sans selection:bg-indigo-500/30 overflow-hidden relative">
      {/* --- BACKGROUND FX --- */}
      <div className="fixed inset-0 pointer-events-none z-0 opacity-[0.03] bg-[url('https://grainy-gradients.vercel.app/noise.svg')]"></div>
      <div className="fixed top-0 left-1/2 -translate-x-1/2 w-[800px] h-[300px] bg-indigo-900/20 rounded-full blur-[120px] pointer-events-none"></div>

      {/* --- SUCCESS CELEBRATION OVERLAY (Paid / Received) --- */}
      <AnimatePresence>
        {successOverlay && successOverlay.type !== "settled" && (
          <motion.div
            className="fixed inset-0 z-[200] flex flex-col items-center justify-center bg-zinc-950/90 backdrop-blur-md"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={() => setSuccessOverlay(null)}
          >
            {/* Glow ring */}
            <motion.div
              className={`absolute w-44 h-44 rounded-full blur-3xl ${successOverlay.type === "paid" ? "bg-rose-500/20" : "bg-emerald-500/20"
                }`}
              initial={{ scale: 0 }}
              animate={{ scale: 2.5, opacity: 0 }}
              transition={{ duration: 1.2, ease: "easeOut" }}
            />

            {/* Particle burst */}
            {[...Array(8)].map((_, i) => (
              <motion.div
                key={i}
                className={`absolute w-2 h-2 rounded-full ${successOverlay.type === "paid" ? "bg-rose-400" : "bg-emerald-400"
                  }`}
                initial={{ scale: 0, x: 0, y: 0, opacity: 1 }}
                animate={{
                  scale: [0, 1, 0.5],
                  x: Math.cos((i * Math.PI * 2) / 8) * 80,
                  y: Math.sin((i * Math.PI * 2) / 8) * 80,
                  opacity: [1, 1, 0],
                }}
                transition={{ duration: 0.8, delay: 0.2, ease: "easeOut" }}
              />
            ))}

            {/* Checkmark circle */}
            <motion.div
              className={`relative w-24 h-24 rounded-full border-2 flex items-center justify-center mb-5 ${successOverlay.type === "paid"
                  ? "border-rose-500"
                  : "border-emerald-500"
                }`}
              initial={{ scale: 0, rotate: -60 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: "spring", stiffness: 200, damping: 24, delay: 0.05 }}
            >
              <motion.div
                className={`absolute inset-0 rounded-full ${successOverlay.type === "paid"
                    ? "bg-rose-600/20"
                    : "bg-emerald-600/20"
                  }`}
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.25, duration: 0.3 }}
              />
              <svg className={`w-12 h-12 ${successOverlay.type === "paid" ? "text-rose-400" : "text-emerald-400"
                  }`} viewBox="0 0 24 24" fill="none">
                <motion.path
                  d="M5 13l4 4L19 7"
                  stroke="currentColor"
                  strokeWidth={2.5}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ delay: 0.35, duration: 0.4, ease: "easeOut" }}
                />
              </svg>
            </motion.div>

            {/* Text */}
            <motion.p
              className="text-xl font-bold text-white mb-1"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5, duration: 0.3 }}
            >
              {successOverlay.type === "paid" ? "Payment Recorded!" : "Receipt Recorded!"}
            </motion.p>
            <motion.p
              className={`text-3xl font-mono font-bold tracking-tight ${successOverlay.type === "paid" ? "text-rose-400" : "text-emerald-400"
                }`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6, duration: 0.3 }}
            >
              {successOverlay.type === "paid" ? "-" : "+"}₹{successOverlay.amount.toFixed(2)}
            </motion.p>
            <motion.p
              className="text-xs text-zinc-500 mt-3"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.8 }}
            >
              Tap anywhere to dismiss
            </motion.p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* --- SETTLE SUCCESS CELEBRATION OVERLAY --- */}
      <AnimatePresence>
        {successOverlay && successOverlay.type === "settled" && (
          <motion.div
            className="fixed inset-0 z-[200] flex flex-col items-center justify-center bg-zinc-950/90 backdrop-blur-xl"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            onClick={() => setSuccessOverlay(null)}
          >
            {/* Multiple expanding glow rings */}
            {[0, 0.3, 0.6].map((delay, i) => (
              <motion.div
                key={`glow-${i}`}
                className="absolute w-40 h-40 rounded-full bg-gradient-to-r from-indigo-500/15 to-violet-500/15 blur-3xl"
                initial={{ scale: 0, opacity: 0.6 }}
                animate={{ scale: 3 + i, opacity: 0 }}
                transition={{ duration: 1.5, delay, ease: "easeOut" }}
              />
            ))}

            {/* Confetti particles — 12 multicolored */}
            {[...Array(12)].map((_, i) => {
              const colors = ["bg-indigo-400", "bg-violet-400", "bg-cyan-400", "bg-amber-400", "bg-emerald-400", "bg-rose-400"];
              const angle = (i * Math.PI * 2) / 12;
              const radius = 90 + (i % 3) * 20;
              return (
                <motion.div
                  key={`confetti-${i}`}
                  className={`absolute rounded-full ${colors[i % colors.length]}`}
                  style={{ width: i % 2 === 0 ? 8 : 6, height: i % 2 === 0 ? 8 : 6 }}
                  initial={{ scale: 0, x: 0, y: 0, opacity: 1 }}
                  animate={{
                    scale: [0, 1.2, 0.6, 0],
                    x: Math.cos(angle) * radius,
                    y: Math.sin(angle) * radius,
                    opacity: [1, 1, 0.8, 0],
                  }}
                  transition={{ duration: 1.1, delay: 0.15 + i * 0.04, ease: "easeOut" }}
                />
              );
            })}

            {/* Falling mini sparkle dots */}
            {[...Array(6)].map((_, i) => (
              <motion.div
                key={`sparkle-${i}`}
                className="absolute w-1 h-1 rounded-full bg-white/60"
                initial={{
                  x: (i - 3) * 40 + Math.random() * 20,
                  y: -60,
                  opacity: 0,
                }}
                animate={{
                  y: 120,
                  opacity: [0, 1, 1, 0],
                }}
                transition={{ duration: 1.8, delay: 0.5 + i * 0.15, ease: "easeIn" }}
              />
            ))}

            {/* Double-ring checkmark */}
            <motion.div
              className="relative w-28 h-28 flex items-center justify-center mb-6"
              initial={{ scale: 0, rotate: -90 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: "spring", stiffness: 180, damping: 14, delay: 0.05 }}
            >
              {/* Outer ring */}
              <motion.div
                className="absolute inset-0 rounded-full border-2 border-indigo-500/50"
                initial={{ scale: 0.5, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 0.1, duration: 0.4 }}
              />
              {/* Inner ring */}
              <motion.div
                className="absolute inset-2 rounded-full border-2 border-violet-400"
                initial={{ scale: 0.5, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 0.2, duration: 0.4 }}
              />
              {/* Fill glow */}
              <motion.div
                className="absolute inset-3 rounded-full bg-gradient-to-br from-indigo-600/25 to-violet-600/25"
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.3, duration: 0.3 }}
              />
              {/* Checkmark */}
              <svg className="w-14 h-14 text-white relative z-10" viewBox="0 0 24 24" fill="none">
                <motion.path
                  d="M5 13l4 4L19 7"
                  stroke="currentColor"
                  strokeWidth={2.5}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ delay: 0.4, duration: 0.5, ease: "easeOut" }}
                />
              </svg>
            </motion.div>

            {/* Title */}
            <motion.p
              className="text-2xl font-bold text-white mb-1"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.55, duration: 0.35 }}
            >
              All Settled! 🎉
            </motion.p>

            {/* Subtitle */}
            <motion.p
              className="text-sm text-zinc-400 mb-4"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.65, duration: 0.3 }}
            >
              Balance with <span className="text-white font-medium">{friendName.username}</span> is clear
            </motion.p>

            {/* Settled amount card */}
            <motion.div
              className="flex flex-col items-center bg-zinc-900/60 border border-white/10 rounded-2xl px-8 py-5 backdrop-blur-sm"
              initial={{ opacity: 0, y: 15, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ delay: 0.75, type: "spring", stiffness: 200, damping: 20 }}
            >
              <span className="text-[10px] uppercase tracking-[0.2em] text-zinc-500 mb-2">Amount Cleared</span>
              <motion.span
                className="text-3xl font-mono font-bold text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-violet-400"
                initial={{ opacity: 0, scale: 0.5 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.9, type: "spring", stiffness: 200, damping: 12 }}
              >
                ₹{successOverlay.amount.toFixed(2)}
              </motion.span>
              <div className="flex items-center gap-2 mt-3">
                <motion.div
                  className="h-px bg-zinc-700 flex-1"
                  initial={{ width: 0 }}
                  animate={{ width: 40 }}
                  transition={{ delay: 1.0, duration: 0.3 }}
                />
                <motion.span
                  className="text-xs font-mono text-emerald-400 font-bold"
                  initial={{ opacity: 0, scale: 0 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 1.1, type: "spring", stiffness: 300, damping: 15 }}
                >
                  ₹0.00
                </motion.span>
                <motion.div
                  className="h-px bg-zinc-700 flex-1"
                  initial={{ width: 0 }}
                  animate={{ width: 40 }}
                  transition={{ delay: 1.0, duration: 0.3 }}
                />
              </div>
              <motion.span
                className="text-[10px] text-emerald-400/70 mt-1 uppercase tracking-wider"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 1.15 }}
              >
                New Balance
              </motion.span>
            </motion.div>

            {/* Dismiss hint */}
            <motion.p
              className="text-xs text-zinc-600 mt-5"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 1.3 }}
            >
              Tap anywhere to dismiss
            </motion.p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* --- HEADER: The Control Panel --- */}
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
              onClick={() => navigate(isMobile ? "/friends" : "/dash")}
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

          {/* RIGHT */}
          <div className="flex items-center gap-1.5">

            <button
              onClick={confirmSendReminder}
              className="p-2 rounded-lg bg-zinc-800/50 hover:bg-yellow-500/10 text-zinc-400 hover:text-yellow-400 border border-transparent hover:border-yellow-500/20 transition-all"
              title="Send Reminder"
            >
              <FaBell size={14} />
            </button>
            <motion.button
              onClick={confirmSettle}
              disabled={loading}
              className={`flex items-center gap-1 px-2 py-1.5 rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-md transition-all duration-200 ${loading
                  ? "opacity-50 cursor-not-allowed"
                  : "hover:from-indigo-500 hover:to-violet-500"
                }`}
              title="Settle Up"
              whileTap={!loading ? { scale: 0.95 } : {}}
              whileHover={!loading ? { scale: 1.03 } : {}}
            >
              {loading ? (
                <motion.span
                  animate={{ opacity: [0.5, 1, 0.5] }}
                  transition={{ duration: 1.5, repeat: Infinity }}
                >
                  Loading...
                </motion.span>
              ) : (
                <>Settle</>
              )}
            </motion.button>
          </div>
        </div>
      </motion.div>

      {/* --- BALANCE TICKER --- */}
      <motion.div
        initial={{ opacity: 0, x: 30 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1], delay: 0.1 }}
        className="relative z-10 py-2 bg-zinc-950/50 border-b border-white/5 backdrop-blur-sm"
      >
        <div
          id="balance-ticker-card"
          className="max-w-3xl mx-auto px-4 flex items-center justify-center gap-2"
        >
          <span className="text-[9px] font-bold uppercase tracking-[0.15em] text-zinc-500">
            Net
          </span>
          <div
            className={`text-4xl font-mono font-medium tracking-tighter ${netBalance >= 0
              ? "text-emerald-400 drop-shadow-[0_0_15px_rgba(52,211,153,0.3)]"
              : "text-rose-400 drop-shadow-[0_0_15px_rgba(251,113,133,0.3)]"
              }`}
          >
            {netBalance >= 0 ? "+" : "-"}₹{Math.abs(netBalance).toFixed(2)}
          </div>
          <span className="text-[10px] text-zinc-500 font-medium">
            {netBalance >= 0 ? "to collect" : "to pay"}
          </span>

          {/* Share Balance Button */}
          <button
            data-ignore-screenshot="true"
            onClick={handleShareBalance}
            className="p-1.5 rounded-lg bg-zinc-800/50 hover:bg-indigo-500/10 text-zinc-400 hover:text-indigo-400 border border-transparent hover:border-indigo-500/20 transition-all"
            title="Share Balance"
          >
            <FaShareAlt size={12} />
          </button>
        </div>
      </motion.div>

      {/* --- STREAM AREA --- */}
      <div
        ref={chatContainerRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto p-4 custom-scrollbar relative z-0"
      >
        <div className="max-w-3xl mx-auto space-y-6">
          {loading ? (
            <div className="h-full flex flex-col items-center justify-center space-y-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className={`w-full max-w-[70%] h-24 bg-zinc-900/50 rounded-xl border border-white/5 animate-pulse flex flex-col p-4 gap-2 ${i % 2 === 0 ? 'self-end' : 'self-start'}`}>
                  <div className="w-1/3 h-3 bg-zinc-800 rounded"></div>
                  <div className="w-1/2 h-2 bg-zinc-800/50 rounded"></div>
                  <div className="mt-auto self-end w-1/4 h-6 bg-indigo-900/20 rounded"></div>
                </div>
              ))}
            </div>
          ) : transactions.length === 0 ? (
            <div className="h-full mt-20 flex flex-col items-center justify-center opacity-50">
              <div className="w-20 h-20 rounded-2xl bg-zinc-900 border border-dashed border-zinc-700 flex items-center justify-center mb-4">
                <span className="text-4xl">🧾</span>
              </div>
              <p className="text-zinc-500 font-mono text-sm">LEDGER_EMPTY</p>
              <p className="text-zinc-600 text-xs mt-1">
                Initialize transaction stream.
              </p>
            </div>
          ) : (
            <>
              {/* Load-more skeleton at top */}
              {loadingMore && (
                <div className="flex flex-col items-center gap-3 mb-6">
                  {[1, 2].map((i) => (
                    <div key={`load-more-${i}`} className={`w-full max-w-[70%] h-20 bg-zinc-900/50 rounded-xl border border-white/5 animate-pulse flex flex-col p-4 gap-2 ${i % 2 === 0 ? 'self-end' : 'self-start'}`}>
                      <div className="w-1/3 h-3 bg-zinc-800 rounded"></div>
                      <div className="w-1/2 h-2 bg-zinc-800/50 rounded"></div>
                      <div className="mt-auto self-end w-1/4 h-5 bg-indigo-900/20 rounded"></div>
                    </div>
                  ))}
                </div>
              )}

              {/* "All caught up" indicator */}
              {!hasMore && transactions.length > 0 && !loadingMore && (
                <div className="flex items-center gap-3 justify-center mb-6 opacity-40">
                  <div className="h-px w-12 bg-zinc-700"></div>
                  <span className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest">Beginning of history</span>
                  <div className="h-px w-12 bg-zinc-700"></div>
                </div>
              )}

              {transactions.map((tx) => {
                const isUser = tx.paidBy._id === userId;
                const owedEntry = isUser
                  ? tx.owedBy.find((o) => o.user._id === friendId)
                  : tx.owedBy.find((o) => o.user._id === userId);
                const amount = owedEntry ? owedEntry.amount : 0;
                const isNonGroup = !tx.group && !tx.groupName;

                return (
                  <div
                    key={tx._id}
                    className={`flex w-full items-center group ${isUser ? "justify-end" : "justify-start"
                      } animate-in slide-in-from-bottom-2 duration-500`}
                  >
                    {/* Options button (Share & Delete) for user's non-group transactions */}
                    {isUser && isNonGroup && (
                      <div className="relative mr-1 flex-shrink-0">
                        <button
                          type="button"
                          onClick={(e) => openTxMenu(e, tx)}
                          className={`p-2 rounded-lg border transition-all flex-shrink-0 ${
                            openMenuTxId === tx._id
                              ? "bg-zinc-800 text-white border-indigo-500/50 opacity-100"
                              : "bg-zinc-800/80 text-zinc-400 hover:text-white hover:bg-zinc-700/80 border-white/5 opacity-60 group-hover:opacity-100"
                          }`}
                          title="Expense Actions (Share / Delete)"
                          aria-label="Expense Actions"
                        >
                          <MoreVertical className="w-3.5 h-3.5" />
                        </button>

                        {openMenuTxId === tx._id && (
                          <div
                            className={`absolute z-50 ${menuOpenUp ? "bottom-full mb-1.5" : "top-full mt-1.5"} left-0 w-48 bg-zinc-900/95 border border-white/10 rounded-xl shadow-2xl p-1.5 backdrop-blur-xl animate-in fade-in zoom-in-95 duration-150`}
                            onClick={(e) => e.stopPropagation()}
                          >
                            <div className="px-2.5 py-1 text-[10px] font-bold text-zinc-400 uppercase tracking-wider border-b border-white/5 mb-1 truncate flex items-center gap-1.5">
                              <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 shrink-0"></span>
                              <span className="truncate">{tx.title || "Expense"}</span>
                            </div>
                            {tx.imageUrl && (
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuTxId(null);
                                  setViewTx(tx);
                                }}
                                className="w-full flex items-center gap-2 px-2.5 py-2 text-xs font-medium text-zinc-200 hover:text-white hover:bg-white/5 rounded-lg transition-colors text-left"
                              >
                                <ImageIcon className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                                <span>Show Image</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuTxId(null);
                                handleShareTransaction(tx._id, amount, friendName, tx.paidBy._id === userId ? storedUser?.upiId : friendName?.upiId);
                              }}
                              className="w-full flex items-center gap-2 px-2.5 py-2 text-xs font-medium text-zinc-200 hover:text-white hover:bg-white/5 rounded-lg transition-colors text-left"
                            >
                              <Forward className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                              <span>Share Receipt</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuTxId(null);
                                setDeleteConfirm(tx);
                              }}
                              className="w-full flex items-center gap-2 px-2.5 py-2 text-xs font-medium text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-lg transition-colors text-left"
                            >
                              <Trash2 className="w-3.5 h-3.5 text-red-400 shrink-0" />
                              <span>Delete</span>
                            </button>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Options button (Edit & Delete) for user's group transactions */}
                    {isUser && !isNonGroup && (
                      <div className="relative mr-1 flex-shrink-0">
                        <button
                          type="button"
                          onClick={(e) => openTxMenu(e, tx)}
                          className={`p-2 rounded-lg border transition-all flex-shrink-0 ${
                            openMenuTxId === tx._id
                              ? "bg-zinc-800 text-white border-indigo-500/50 opacity-100"
                              : "bg-zinc-800/80 text-zinc-400 hover:text-white hover:bg-zinc-700/80 border-white/5 opacity-60 group-hover:opacity-100"
                          }`}
                          title="Group Expense Actions (Edit / Delete)"
                          aria-label="Group Expense Actions"
                        >
                          <MoreVertical className="w-3.5 h-3.5" />
                        </button>

                        {openMenuTxId === tx._id && (
                          <div
                            className={`absolute z-50 ${menuOpenUp ? "bottom-full mb-1.5" : "top-full mt-1.5"} left-0 w-48 bg-zinc-900/95 border border-white/10 rounded-xl shadow-2xl p-1.5 backdrop-blur-xl animate-in fade-in zoom-in-95 duration-150`}
                            onClick={(e) => e.stopPropagation()}
                          >
                            <div className="px-2.5 py-1 text-[10px] font-bold text-zinc-400 uppercase tracking-wider border-b border-white/5 mb-1 truncate flex items-center gap-1.5">
                              <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 shrink-0"></span>
                              <span className="truncate">{tx.groupName || "Group Expense"}</span>
                            </div>
                            {tx.imageUrl && (
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuTxId(null);
                                  setViewTx(tx);
                                }}
                                className="w-full flex items-center gap-2 px-2.5 py-2 text-xs font-medium text-zinc-200 hover:text-white hover:bg-white/5 rounded-lg transition-colors text-left"
                              >
                                <ImageIcon className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                                <span>Show Image</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuTxId(null);
                                handleEditGroupExpense(tx);
                              }}
                              className="w-full flex items-center gap-2 px-2.5 py-2 text-xs font-medium text-zinc-200 hover:text-white hover:bg-white/5 rounded-lg transition-colors text-left"
                            >
                              <Pencil className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                              <span>Edit Expense</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuTxId(null);
                                handleDeleteGroupExpense(tx);
                              }}
                              className="w-full flex items-center gap-2 px-2.5 py-2 text-xs font-medium text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-lg transition-colors text-left"
                            >
                              <Trash2 className="w-3.5 h-3.5 text-red-400 shrink-0" />
                              <span>Delete in Group</span>
                            </button>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Digital Receipt Bubble */}
                    <div className={`relative max-w-[85%] sm:max-w-xs`}>
                      {/* Visual Connector Line to Side */}
                      <div
                        className={`absolute top-4 w-2 h-[1px] ${isUser
                          ? "-right-2 bg-indigo-500/50"
                          : "-left-2 bg-zinc-600/50"
                          }`}
                      ></div>

                      <div
                        id={`tx-card-${tx._id}`}
                        className={`
                        relative p-4 rounded-xl border backdrop-blur-md shadow-lg transition-all duration-300
                        ${isUser
                            ? "bg-indigo-950/30 border-indigo-500/30 rounded-tr-sm hover:border-indigo-500/50"
                            : "bg-zinc-900/60 border-white/10 rounded-tl-sm hover:border-white/20"
                          }
                        `}
                        >
                        {/* Header: Title & Date */}
                        <div className="flex justify-between items-start gap-4 mb-2 border-b border-white/5 pb-2">
                          <span
                            className={`text-sm font-bold truncate ${isUser ? "text-indigo-200" : "text-zinc-200"
                              }`}
                          >
                            {tx.title || "Untitled Transaction"}
                          </span>
                          <div className="flex justify-between iterms-start gap-1">
                            <span className="text-[10px] font-mono text-zinc-500 whitespace-nowrap pt-0.5">
                              {new Date(tx.createdAt).toLocaleDateString([])}
                            </span>
                            <span className="text-[10px] font-mono text-zinc-500 whitespace-nowrap pt-0.5">
                              {new Date(tx.createdAt).toLocaleTimeString([])}
                            </span>
                          </div>
                        </div>

                        {/* Content: Amount & Who Paid */}
                        <div className="flex justify-between items-end">
                          <div className="flex flex-col mr-2">
                            <span className="text-[10px] text-zinc-500 uppercase tracking-wider mb-0.5">
                              {isUser ? "You Paid" : "They Paid"}
                            </span>
                            <span className="text-[10px] text-zinc-400 bg-black/20 px-1.5 py-0.5 rounded">
                              {tx.groupName}
                            </span>
                          </div>
                          <div
                            className={`text-2xl font-mono font-medium tracking-tight ${isUser ? "text-indigo-400" : "text-white"
                              }`}
                          >
                            ₹{amount.toFixed(2)}
                          </div>
                        </div>

                        {/* Corner Decoration */}
                        <div
                          className={`absolute bottom-0 w-3 h-3 border-b border-l ${isUser
                            ? "right-0 border-indigo-500/30 rounded-bl-lg"
                            : "left-0 border-zinc-500/30 rounded-br-lg"
                          }`}
                        ></div>
                      </div>
                    </div>

                    {/* Options button (Share & Delete) for friend's non-group transactions */}
                    {!isUser && isNonGroup && (
                      <div className="relative ml-1 flex-shrink-0">
                        <button
                          type="button"
                          onClick={(e) => openTxMenu(e, tx)}
                          className={`p-2 rounded-lg border transition-all flex-shrink-0 ${
                            openMenuTxId === tx._id
                              ? "bg-zinc-800 text-white border-indigo-500/50 opacity-100"
                              : "bg-zinc-800/80 text-zinc-400 hover:text-white hover:bg-zinc-700/80 border-white/5 opacity-60 group-hover:opacity-100"
                          }`}
                          title="Expense Actions (Share / Delete)"
                          aria-label="Expense Actions"
                        >
                          <MoreVertical className="w-3.5 h-3.5" />
                        </button>

                        {openMenuTxId === tx._id && (
                          <div
                            className={`absolute z-50 ${menuOpenUp ? "bottom-full mb-1.5" : "top-full mt-1.5"} right-0 w-48 bg-zinc-900/95 border border-white/10 rounded-xl shadow-2xl p-1.5 backdrop-blur-xl animate-in fade-in zoom-in-95 duration-150`}
                            onClick={(e) => e.stopPropagation()}
                          >
                            <div className="px-2.5 py-1 text-[10px] font-bold text-zinc-400 uppercase tracking-wider border-b border-white/5 mb-1 truncate flex items-center gap-1.5">
                              <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 shrink-0"></span>
                              <span className="truncate">{tx.title || "Expense"}</span>
                            </div>
                            {tx.imageUrl && (
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuTxId(null);
                                  setViewTx(tx);
                                }}
                                className="w-full flex items-center gap-2 px-2.5 py-2 text-xs font-medium text-zinc-200 hover:text-white hover:bg-white/5 rounded-lg transition-colors text-left"
                              >
                                <ImageIcon className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                                <span>Show Image</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuTxId(null);
                                handleShareTransaction(tx._id, amount, friendName, tx.paidBy._id === userId ? storedUser?.upiId : friendName?.upiId);
                              }}
                              className="w-full flex items-center gap-2 px-2.5 py-2 text-xs font-medium text-zinc-200 hover:text-white hover:bg-white/5 rounded-lg transition-colors text-left"
                            >
                              <Forward className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                              <span>Share Receipt</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuTxId(null);
                                setDeleteConfirm(tx);
                              }}
                              className="w-full flex items-center gap-2 px-2.5 py-2 text-xs font-medium text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-lg transition-colors text-left"
                            >
                              <Trash2 className="w-3.5 h-3.5 text-red-400 shrink-0" />
                              <span>Delete</span>
                            </button>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Options button (Edit & Delete) for friend's group transactions */}
                    {!isUser && !isNonGroup && (
                      <div className="relative ml-1 flex-shrink-0">
                        <button
                          type="button"
                          onClick={(e) => openTxMenu(e, tx)}
                          className={`p-2 rounded-lg border transition-all flex-shrink-0 ${
                            openMenuTxId === tx._id
                              ? "bg-zinc-800 text-white border-indigo-500/50 opacity-100"
                              : "bg-zinc-800/80 text-zinc-400 hover:text-white hover:bg-zinc-700/80 border-white/5 opacity-60 group-hover:opacity-100"
                          }`}
                          title="Group Expense Actions (Edit / Delete)"
                          aria-label="Group Expense Actions"
                        >
                          <MoreVertical className="w-3.5 h-3.5" />
                        </button>

                        {openMenuTxId === tx._id && (
                          <div
                            className={`absolute z-50 ${menuOpenUp ? "bottom-full mb-1.5" : "top-full mt-1.5"} right-0 w-48 bg-zinc-900/95 border border-white/10 rounded-xl shadow-2xl p-1.5 backdrop-blur-xl animate-in fade-in zoom-in-95 duration-150`}
                            onClick={(e) => e.stopPropagation()}
                          >
                            <div className="px-2.5 py-1 text-[10px] font-bold text-zinc-400 uppercase tracking-wider border-b border-white/5 mb-1 truncate flex items-center gap-1.5">
                              <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 shrink-0"></span>
                              <span className="truncate">{tx.groupName || "Group Expense"}</span>
                            </div>
                            {tx.imageUrl && (
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuTxId(null);
                                  setViewTx(tx);
                                }}
                                className="w-full flex items-center gap-2 px-2.5 py-2 text-xs font-medium text-zinc-200 hover:text-white hover:bg-white/5 rounded-lg transition-colors text-left"
                              >
                                <ImageIcon className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                                <span>Show Image</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuTxId(null);
                                handleEditGroupExpense(tx);
                              }}
                              className="w-full flex items-center gap-2 px-2.5 py-2 text-xs font-medium text-zinc-200 hover:text-white hover:bg-white/5 rounded-lg transition-colors text-left"
                            >
                              <Pencil className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                              <span>Edit Expense</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuTxId(null);
                                handleDeleteGroupExpense(tx);
                              }}
                              className="w-full flex items-center gap-2 px-2.5 py-2 text-xs font-medium text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-lg transition-colors text-left"
                            >
                              <Trash2 className="w-3.5 h-3.5 text-red-400 shrink-0" />
                              <span>Delete in Group</span>
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            <div ref={bottomRef} />
            </>
          )}
        </div>
      </div>

      {/* --- SCROLL TO BOTTOM --- */}
      {!isAtBottom && (
        <button
          onClick={scrollToBottom}
          className="absolute bottom-36 left-1/2 -translate-x-1/2 z-50 p-3 rounded-full bg-zinc-800 text-indigo-400 shadow-lg border border-white/10 hover:bg-zinc-700 transition-all"
        >
          <FaArrowDown size={14} />
        </button>
      )}

      {/* --- COMMAND BAR (Input) --- */}
      <motion.div
        initial={{ opacity: 0, x: -30 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1], delay: 0.2 }}
        className="p-4 bg-zinc-950/80 backdrop-blur-xl border-t border-white/5 relative z-30"
      >
        <div className="max-w-3xl mx-auto flex flex-col gap-3">
          {/* Input Capsule */}
          <div className="flex items-center gap-3 p-1.5 bg-zinc-900 border border-white/10 rounded-2xl shadow-inner focus-within:border-indigo-500/50 transition-colors">
            {/* Amount Field */}
            <div className="relative pl-3">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500 font-mono">
                ₹
              </span>
              <input
                type="number"
                step="0.01"
                min="0"
                value={amount}
                onChange={(e) => {
                  /* keeping existing logic */
                  let value = e.target.value;
                  if (value === "") return setAmount("");
                  if (
                    !value.startsWith("0.") &&
                    !value.startsWith("-0.") &&
                    value.length > 1 &&
                    !value.startsWith("-")
                  ) {
                    value = value.replace(/^0+/, "");
                  } else if (
                    value.startsWith("-") &&
                    value.length > 2 &&
                    !value.startsWith("-0.")
                  ) {
                    value = "-" + value.replace(/^-0+/, "");
                  }
                  const parsed = parseFloat(value);
                  setAmount(isNaN(parsed) ? "" : parsed);
                }}
                className="w-24 bg-transparent text-white font-mono font-medium focus:outline-none pl-4 py-2 placeholder-zinc-600"
                placeholder="0.00"
              />
            </div>

            {/* Divider */}
            <div className="w-px h-6 bg-zinc-700"></div>

            {/* Description Field */}
            <input
              type="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              className="flex-1 bg-transparent text-white text-sm focus:outline-none px-2 py-2 placeholder-zinc-600"
              placeholder="Add a note..."
            />
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3">
            <button
              onClick={confirmReceived}
              disabled={loading}
              className="flex-1 py-3 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/20 text-emerald-400 text-xs font-bold uppercase tracking-wider transition-all active:scale-[0.98]"
            >
              + Received
            </button>
            <button
              onClick={confirmPaid}
              disabled={loading}
              className="flex-1 py-3 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 text-rose-400 text-xs font-bold uppercase tracking-wider transition-all active:scale-[0.98]"
            >
              - Paid
            </button>
          </div>
        </div>
      </motion.div>

      {/* --- CONFIRMATION MODAL - SETTLE UP --- */}
      <AnimatePresence>
        {showConfirm && (
          <motion.div
            className="absolute inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            <motion.div
              className="w-full max-w-sm bg-zinc-900 border border-white/10 rounded-2xl p-6 shadow-2xl overflow-hidden relative"
              initial={{ opacity: 0, scale: 0.85, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 10 }}
              transition={{ type: "spring", stiffness: 300, damping: 24 }}
            >
              {/* Decorative gradient orb */}
              <div className="absolute -top-10 -right-10 w-32 h-32 bg-gradient-to-br from-indigo-600/20 to-violet-600/20 rounded-full blur-2xl pointer-events-none" />

              <h3 className="text-lg font-bold text-white mb-1 flex items-center gap-2">
                <span className="text-xl">⚖️</span> Execute Settlement?
              </h3>
              <p className="text-sm text-zinc-400 mb-4">
                This will zero out all pending balances with{" "}
                <strong className="text-white">{friendName.username}</strong>.
              </p>

              {/* Balance preview card */}
              <motion.div
                className="bg-zinc-800/60 border border-white/5 rounded-xl p-4 mb-5"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15, duration: 0.3 }}
              >
                <div className="flex items-center justify-between mb-3">
                  <span className="text-[10px] uppercase tracking-wider text-zinc-500 font-bold">Current Balance</span>
                  <span className={`text-lg font-mono font-bold ${netBalance >= 0 ? "text-emerald-400" : "text-rose-400"}`}>
                    {netBalance >= 0 ? "+" : "-"}₹{Math.abs(netBalance).toFixed(2)}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="flex-1 h-px bg-zinc-700" />
                  <motion.svg
                    className="w-4 h-4 text-indigo-400"
                    viewBox="0 0 24 24"
                    fill="none"
                    initial={{ rotate: 0 }}
                    animate={{ rotate: 360 }}
                    transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                  >
                    <path d="M12 2v4m0 12v4M4.93 4.93l2.83 2.83m8.48 8.48l2.83 2.83M2 12h4m12 0h4M4.93 19.07l2.83-2.83m8.48-8.48l2.83-2.83" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" />
                  </motion.svg>
                  <div className="flex-1 h-px bg-zinc-700" />
                </div>
                <div className="flex items-center justify-between mt-3">
                  <span className="text-[10px] uppercase tracking-wider text-zinc-500 font-bold">After Settlement</span>
                  <span className="text-lg font-mono font-bold text-emerald-400">₹0.00</span>
                </div>
              </motion.div>

              <div className="flex gap-3">
                <button
                  onClick={handleConfirmNo}
                  className="flex-1 py-2.5 rounded-lg border border-zinc-700 text-zinc-300 font-medium hover:bg-zinc-800 transition-colors"
                >
                  Cancel
                </button>
                <motion.button
                  onClick={handleConfirmYes}
                  disabled={loading}
                  className="flex-1 py-2.5 rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 text-white font-medium hover:from-indigo-500 hover:to-violet-500 shadow-lg shadow-indigo-900/30 transition-all"
                  whileTap={{ scale: 0.96 }}
                >
                  Settle All
                </motion.button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* --- CONFIRMATION MODAL - PAID --- */}
      <AnimatePresence>
        {showPaidConfirm && (
          <motion.div
            className="absolute inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            <motion.div
              className="w-full max-w-sm bg-zinc-900 border border-white/10 rounded-2xl p-6 shadow-2xl"
              initial={{ opacity: 0, scale: 0.85, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 10 }}
              transition={{ type: "spring", stiffness: 300, damping: 24 }}
            >
              <h3 className="text-lg font-bold text-white mb-2">
                Confirm Payment?
              </h3>
              <p className="text-sm text-zinc-400 mb-4">
                You are recording that <strong className="text-rose-400">you paid ₹{Math.abs(amount)}</strong> to{" "}
                <strong className="text-white">{friendName.username}</strong>.
                Or on behalf of <strong className="text-white">{friendName.username}</strong>.
              </p>
              <p className="text-xs text-zinc-500 bg-zinc-800/50 border border-white/5 rounded-lg p-3 mb-6">
                <strong className="text-zinc-300">Note:</strong> "{text}"<br />
                <strong className="text-zinc-300 mt-2 block">Effect:</strong> This will reduce your balance by ₹{Math.abs(amount)}. If they owed you money, they will owe less. If you already owe them, you'll owe more.
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() => setShowPaidConfirm(false)}
                  className="flex-1 py-2.5 rounded-lg border border-zinc-700 text-zinc-300 font-medium hover:bg-zinc-800 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handlePaid}
                  className="flex-1 py-2.5 rounded-lg bg-rose-600 text-white font-medium hover:bg-rose-500 shadow-lg shadow-rose-900/20 transition-colors"
                >
                  Confirm Payment
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* --- CONFIRMATION MODAL - RECEIVED --- */}
      <AnimatePresence>
        {showReceivedConfirm && (
          <motion.div
            className="absolute inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            <motion.div
              className="w-full max-w-sm bg-zinc-900 border border-white/10 rounded-2xl p-6 shadow-2xl"
              initial={{ opacity: 0, scale: 0.85, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 10 }}
              transition={{ type: "spring", stiffness: 300, damping: 24 }}
            >
              <h3 className="text-lg font-bold text-white mb-2">
                Confirm Receipt?
              </h3>
              <p className="text-sm text-zinc-400 mb-4">
                You are recording that you <strong className="text-emerald-400">received ₹{Math.abs(amount)}</strong> from{" "}
                <strong className="text-white">{friendName.username}</strong>.
                Or <strong className="text-white">{friendName.username}</strong> paid <strong className="text-emerald-400">received ₹{Math.abs(amount)}</strong> on your behalf.
              </p>
              <p className="text-xs text-zinc-500 bg-zinc-800/50 border border-white/5 rounded-lg p-3 mb-6">
                <strong className="text-zinc-300">Note:</strong> "{text}"<br />
                <strong className="text-zinc-300 mt-2 block">Effect:</strong> This will increase your balance by ₹{Math.abs(amount)}. If they owed you money, they will owe more. If you owed them, you'll owe less.
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() => setShowReceivedConfirm(false)}
                  className="flex-1 py-2.5 rounded-lg border border-zinc-700 text-zinc-300 font-medium hover:bg-zinc-800 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleReceived}
                  className="flex-1 py-2.5 rounded-lg bg-emerald-600 text-white font-medium hover:bg-emerald-500 shadow-lg shadow-emerald-900/20 transition-colors"
                >
                  Confirm Receipt
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* --- CONFIRMATION MODAL - SEND REMINDER --- */}
      <AnimatePresence>
        {showReminderConfirm && (
          <motion.div
            className="absolute inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            <motion.div
              className="w-full max-w-sm bg-zinc-900 border border-white/10 rounded-2xl p-6 shadow-2xl"
              initial={{ opacity: 0, scale: 0.85, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 10 }}
              transition={{ type: "spring", stiffness: 300, damping: 24 }}
            >
              <h3 className="text-lg font-bold text-white mb-2">
                Send Payment Reminder?
              </h3>
              <p className="text-sm text-zinc-400 mb-4">
                Do you want to send a reminder to{" "}
                <strong className="text-white">{friendName.username}</strong> to settle the balance between you guys?
              </p>
              <p className="text-xs text-zinc-500 bg-zinc-800/50 border border-white/5 rounded-lg p-3 mb-6">
                <strong className="text-zinc-300">Current Balance:</strong> <span className="text-emerald-400">+₹{Math.abs(netBalance).toFixed(2)}</span><br />
                <strong className="text-zinc-300 mt-2 block">Effect:</strong> This will send a push notification to {friendName.username} reminding them about the pending balance.
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() => setShowReminderConfirm(false)}
                  className="flex-1 py-2.5 rounded-lg border border-zinc-700 text-zinc-300 font-medium hover:bg-zinc-800 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSendReminder}
                  className="flex-1 py-2.5 rounded-lg bg-yellow-600 text-white font-medium hover:bg-yellow-500 shadow-lg shadow-yellow-900/20 transition-colors"
                >
                  Send Reminder
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* --- DELETE CONFIRMATION MODAL --- */}
      <AnimatePresence>
        {deleteConfirm && (() => {
          const isDeletePayerUser =
            (deleteConfirm.paidBy?._id || deleteConfirm.paidBy) === userId;
          const owedEntry = isDeletePayerUser
            ? deleteConfirm.owedBy?.find((o) => (o.user?._id || o.user) === friendId)
            : deleteConfirm.owedBy?.find((o) => (o.user?._id || o.user) === userId);
          const deleteTxAmount = owedEntry
            ? owedEntry.amount
            : deleteConfirm.amount || 0;
          const projectedBalance = isDeletePayerUser
            ? netBalance - deleteTxAmount
            : netBalance + deleteTxAmount;

          const currentDisplay = getBalanceDisplay(netBalance);
          const projectedDisplay = getBalanceDisplay(projectedBalance);

          return (
            <motion.div
              className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setDeleteConfirm(null)}
            >
              <motion.div
                className="w-full max-w-sm bg-zinc-900 border border-white/10 rounded-3xl p-6 sm:p-7 shadow-2xl relative overflow-hidden"
                initial={{ opacity: 0, scale: 0.85, y: 15 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9, y: 10 }}
                transition={{ type: "spring", stiffness: 300, damping: 24 }}
                onClick={(e) => e.stopPropagation()}
              >
                {/* Top accent line */}
                <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-red-500/50 to-transparent" />

                <div className="flex flex-col items-center text-center mb-5">
                  <div className="w-14 h-14 bg-red-500/10 rounded-full flex items-center justify-center mb-3 ring-2 ring-red-500/20 ring-offset-4 ring-offset-zinc-900">
                    <Trash2 className="w-6 h-6 text-red-400" />
                  </div>
                  <h3 className="text-xl font-bold text-white tracking-tight">
                    Delete Transaction?
                  </h3>
                  <p className="text-zinc-400 text-xs mt-1">
                    Do you want to delete this expense?
                  </p>
                </div>

                {/* Expense Details Card */}
                <div className="bg-zinc-800/50 border border-white/5 rounded-2xl p-4 mb-4">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                      Expense Title
                    </span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-zinc-700/50 text-zinc-300 font-medium">
                      {isDeletePayerUser ? "You Paid" : `${friendName?.username || "Friend"} Paid`}
                    </span>
                  </div>
                  <p className="text-white font-bold text-base truncate mb-3">
                    {deleteConfirm.title || "Untitled Transaction"}
                  </p>
                  <div className="flex items-baseline justify-between border-t border-white/5 pt-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                      Amount
                    </span>
                    <span className="text-2xl font-mono font-bold text-red-400">
                      ₹{deleteTxAmount.toFixed(2)}
                    </span>
                  </div>
                </div>

                {/* Balance Impact Card */}
                <div className="bg-indigo-950/20 border border-indigo-500/20 rounded-2xl p-4 mb-4">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-400 block mb-2">
                    Balance Impact (Net Position)
                  </span>

                  <div className="grid grid-cols-2 gap-2 bg-zinc-900/70 p-2.5 rounded-xl border border-white/5">
                    <div>
                      <span className="text-[9px] text-zinc-500 uppercase tracking-wider block">
                        Current
                      </span>
                      <span className={`text-sm font-mono font-bold ${currentDisplay.colorClass}`}>
                        {currentDisplay.formatted}
                      </span>
                      <span className="text-[10px] text-zinc-400 block truncate">
                        {currentDisplay.label}
                      </span>
                    </div>
                    <div className="border-l border-white/5 pl-2.5">
                      <span className="text-[9px] text-indigo-400 uppercase tracking-wider block">
                        New Balance
                      </span>
                      <span className={`text-sm font-mono font-bold ${projectedDisplay.colorClass}`}>
                        {projectedDisplay.formatted}
                      </span>
                      <span className="text-[10px] text-zinc-400 block truncate">
                        {projectedDisplay.label}
                      </span>
                    </div>
                  </div>

                  <p className="text-[11px] text-zinc-400 mt-2.5 leading-relaxed">
                    This action will update the balance. The new balance of{" "}
                    <strong className="text-white font-mono">{projectedDisplay.formatted}</strong>{" "}
                    will be reflected under <strong className="text-white">Net Position</strong> at the top of this screen.
                  </p>
                </div>

                {/* Warning */}
                <div className="bg-red-500/10 border border-red-500/20 rounded-xl px-3 py-2.5 mb-5">
                  <p className="text-[11px] text-red-300 leading-tight">
                    ⚠️ Once deleted, the transaction won't be visible and cannot be accessed forever.
                  </p>
                </div>

                {/* Action buttons */}
                <div className="flex gap-3">
                  <button
                    onClick={() => setDeleteConfirm(null)}
                    className="flex-1 py-3 rounded-xl bg-zinc-800 border border-white/5 text-zinc-300 hover:text-white hover:bg-zinc-700 transition-all font-semibold text-xs uppercase tracking-wider"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleDeleteExpense}
                    className="flex-1 py-3 rounded-xl bg-red-600 hover:bg-red-500 text-white shadow-lg shadow-red-500/20 transition-all font-semibold text-xs uppercase tracking-wider active:scale-95"
                  >
                    Delete
                  </button>
                </div>
              </motion.div>
            </motion.div>
          );
        })()}
      </AnimatePresence>

      {/* --- DELETE SUCCESS ANIMATION OVERLAY --- */}
      <AnimatePresence>
        {deleteSuccessOverlay && (
          <motion.div
            className="fixed inset-0 z-[200] flex flex-col items-center justify-center bg-zinc-950/90 backdrop-blur-md"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={() => setDeleteSuccessOverlay(false)}
          >
            <motion.div
              className="absolute w-44 h-44 rounded-full blur-3xl bg-emerald-500/20"
              initial={{ scale: 0 }}
              animate={{ scale: 2.5, opacity: 0 }}
              transition={{ duration: 1.2, ease: "easeOut" }}
            />

            {/* Checkmark circle with spring animation */}
            <motion.div
              className="relative w-24 h-24 rounded-full border-2 border-emerald-500 flex items-center justify-center mb-5"
              initial={{ scale: 0, rotate: -60 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{
                type: "spring",
                stiffness: 200,
                damping: 14,
                delay: 0.1,
              }}
            >
              <motion.div
                className="absolute inset-0 rounded-full bg-emerald-600/20"
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.3, duration: 0.3 }}
              />
              <svg
                className="w-12 h-12 text-emerald-400 z-10"
                viewBox="0 0 24 24"
                fill="none"
              >
                <motion.path
                  d="M5 13l4 4L19 7"
                  stroke="currentColor"
                  strokeWidth={2.5}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ delay: 0.4, duration: 0.5, ease: "easeOut" }}
                />
              </svg>
            </motion.div>

            <motion.p
              className="text-2xl font-bold text-white mb-1"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5, duration: 0.35 }}
            >
              Transaction Deleted!
            </motion.p>
            <motion.p
              className="text-sm text-zinc-400 mb-2"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6, duration: 0.3 }}
            >
              Successfully deleted and balance updated
            </motion.p>
            <motion.p
              className="text-xs text-zinc-600 mt-4"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.8 }}
            >
              Tap anywhere to dismiss
            </motion.p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* --- VIEW SCREENSHOT POPUP --- */}
      <ScreenshotModal tx={viewTx} onClose={() => setViewTx(null)} />
    </div>
  );
};

export default TransactionHistory;