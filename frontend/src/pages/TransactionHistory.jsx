import { useParams, useNavigate, useLocation } from "react-router-dom";
import { useEffect, useMemo } from "react";
import ScreenshotModal from "../components/ScreenshotModal";
import Cookies from "js-cookie";
import api from "../utils/api";
import { applyFilters } from "../utils/expenseFilters";

import { useTransactionStates } from "../hooks/transaction-history/useTransactionStates";

import {
  useTxMenu,
  useScroll,
  useFetchData,
  useLoadMoreTransactions,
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

// Import extracted components
import {
  SuccessOverlay,
  PaidModal,
  ReceivedModal,
  ReminderModal,
  SettleModal,
  DeleteModal,
  DeleteSuccessOverlay,
  Header,
  BalanceTracker,
  StreamArea,
  CommandBar,
} from "../components/transaction-history";

// Import ExpenseFilters component
import ExpenseFilters from "../components/transaction-history/ExpenseFilters";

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
    useRefs: { chatContainerRef, bottomRef, filterRef },
    useUserId: { userId },
    useFilterState: { activeFilters, setActiveFilters, handleApplyFilters, handleClearAllFilters, hasActiveFilters },
  } = useTransactionStates();

  // Apply filters to transactions - always apply client-side as fallback
  // Server-side filtering is used for initial fetch + pagination, but client-side
  // ensures correct results even if server filtering fails
  const displayTransactions = useMemo(() => {
    return applyFilters(transactions, {
      searchQuery: activeFilters.searchQuery?.trim() || "",
      startDate: activeFilters.startDate,
      endDate: activeFilters.endDate,
      selectedMonth: activeFilters.selectedMonth
    });
  }, [transactions, activeFilters]);

  // --- DATA FETCHING ---

  // Initial fetch with search query from filters
  const { fetchData } = useFetchData(api, navigate, friendId, setStoredUser, setFriendName, setNetBalance, setTransactions, setHasMore, setNextCursor, setActivityInfo, setLoading, activeFilters.searchQuery);

  // Load more transactions (includes search query for pagination)
  const { loadMoreTransactions } = useLoadMoreTransactions(api, friendId, hasMore, loadingMore, nextCursor, setLoadingMore, setTransactions, setHasMore, setNextCursor, chatContainerRef, activeFilters.searchQuery);

  // --- CONTROLLERS ---
  const { openTxMenu } = useTxMenu(chatContainerRef, openMenuTxId, setOpenMenuTxId, menuOpenUp, setMenuOpenUp);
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

  // Fetch data on mount / friendId change / search query change
  useEffect(() => {
    // Reset pagination for fresh fetch (especially important when search query changes)
    setHasMore(true);
    setNextCursor(null);
    fetchData(storedUser, false);
  }, [friendId, activeFilters.searchQuery]);

  // Refresh silently when the connection returns (e.g. the page was opened
  // offline and was showing the cached copy)
  useEffect(() => {
    const handleOnline = () => fetchData(storedUser, true);
    window.addEventListener("online", handleOnline);
    return () => window.removeEventListener("online", handleOnline);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Scroll to bottom when filters are cleared/changed and list becomes non-empty
  useEffect(() => {
    // If we have displayTransactions and no active filters, scroll to bottom
    // hasActiveFiltersProp is passed from parent to indicate if filters are active
    if (displayTransactions.length > 0 && !hasActiveFilters) {
      scrollToBottom();
    }
  }, [displayTransactions.length, hasActiveFilters]);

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

      {/* --- SUCCESS OVERLAY (Paid / Received) */}
      <SuccessOverlay
        successOverlay={successOverlay}
        setSuccessOverlay={setSuccessOverlay}
        friendName={friendName}
        type={successOverlay?.type}
        amount={successOverlay?.amount}
      />

      {/* --- HEADER: The Control Panel */}
      <Header
        friendName={friendName}
        loading={loading}
        getActivityText={getActivityText}
        confirmSendReminder={confirmSendReminder}
        confirmSettle={confirmSettle}
        openTxMenu={openTxMenu}
        setOpenMenuTxId={setOpenMenuTxId}
        setViewTx={setViewTx}
        setDeleteConfirm={setDeleteConfirm}
        handleShareTransaction={handleShareTransaction}
        storedUser={storedUser}
        userId={userId}
        handleEditGroupExpense={handleEditGroupExpense}
        handleDeleteGroupExpense={handleDeleteGroupExpense}
        isMobile={isMobile}
        navigate={navigate}
        onOpenFilters={() => filterRef.current?.open()}
        onCloseFilters={() => filterRef.current?.close()}
      />

      {/* --- BALANCE TICKER --- */}
      <BalanceTracker
        netBalance={netBalance}
        loading={loading}
        handleShareBalance={handleShareBalance}
      />

      {/* --- EXPENSE FILTERS (rendered in tree for filterRef, modal portal handles positioning) --- */}
      <ExpenseFilters
        ref={filterRef}
        searchQuery={activeFilters.searchQuery || ""}
        startDate={activeFilters.startDate || ""}
        endDate={activeFilters.endDate || ""}
        selectedMonth={activeFilters.selectedMonth || ""}
        onApply={handleApplyFilters}
        onClearAll={handleClearAllFilters}
      />

      {/* --- STREAM AREA --- */}
      <StreamArea
        transactions={displayTransactions}
        loading={loading}
        loadingMore={loadingMore}
        hasMore={hasMore}
        openTxMenu={openTxMenu}
        openMenuTxId={openMenuTxId}
        menuOpenUp={menuOpenUp}
        handleShareTransaction={handleShareTransaction}
        handleEditGroupExpense={handleEditGroupExpense}
        handleDeleteGroupExpense={handleDeleteGroupExpense}
        setOpenMenuTxId={setOpenMenuTxId}
        setViewTx={setViewTx}
        storedUser={storedUser}
        userId={userId}
        friendId={friendId}
        getBalanceDisplay={getBalanceDisplay}
        netBalance={netBalance}
        handleDeleteExpense={handleDeleteExpense}
        deleteConfirm={deleteConfirm}
        setDeleteConfirm={setDeleteConfirm}
        chatContainerRef={chatContainerRef}
        bottomRef={bottomRef}
        handleScroll={handleScroll}
        activeFilters={activeFilters}
        hasActiveFiltersProp={hasActiveFilters}
      />

      {/* --- CONFIRMATION MODAL - SETTLE UP --- */}
      <SettleModal
        showConfirm={showConfirm}
        setShowConfirm={setShowConfirm}
        handleConfirmYes={handleConfirmYes}
        handleConfirmNo={handleConfirmNo}
        netBalance={netBalance}
        friendName={friendName}
        loading={loading}
      />

      {/* --- CONFIRMATION MODAL - PAID --- */}
      <PaidModal
        showPaidConfirm={showPaidConfirm}
        setShowPaidConfirm={setShowPaidConfirm}
        amount={amount}
        text={text}
        friendName={friendName}
        handlePaid={handlePaid}
        loading={loading}
      />

      {/* --- CONFIRMATION MODAL - RECEIVED --- */}
      <ReceivedModal
        showReceivedConfirm={showReceivedConfirm}
        setShowReceivedConfirm={setShowReceivedConfirm}
        amount={amount}
        text={text}
        friendName={friendName}
        handleReceived={handleReceived}
      />

      {/* --- CONFIRMATION MODAL - SEND REMINDER --- */}
      <ReminderModal
        showReminderConfirm={showReminderConfirm}
        setShowReminderConfirm={setShowReminderConfirm}
        netBalance={netBalance}
        friendName={friendName}
        handleSendReminder={handleSendReminder}
        loading={loading}
      />

      {/* --- DELETE CONFIRMATION MODAL --- */}
      <DeleteModal
        deleteConfirm={deleteConfirm}
        loading={loading}
        handleDeleteExpense={handleDeleteExpense}
        setDeleteConfirm={setDeleteConfirm}
        getBalanceDisplay={getBalanceDisplay}
        netBalance={netBalance}
        friendName={friendName}
        friendId={friendId}
        userId={userId}
      />

      {/* --- DELETE SUCCESS ANIMATION OVERLAY --- */}
      <DeleteSuccessOverlay
        deleteSuccessOverlay={deleteSuccessOverlay}
        setDeleteSuccessOverlay={setDeleteSuccessOverlay}
      />

      {/* --- COMMAND BAR (Input) --- */}
      <CommandBar
        amount={amount}
        setAmount={setAmount}
        text={text}
        setText={setText}
        loading={loading}
        confirmReceived={confirmReceived}
        confirmPaid={confirmPaid}
        isAtBottom={isAtBottom}
        scrollToBottom={scrollToBottom}
      />

      {/* --- VIEW SCREENSHOT POPUP --- */}
      <ScreenshotModal tx={viewTx} onClose={() => setViewTx(null)} />
    </div>
  );
};

export default TransactionHistory;
