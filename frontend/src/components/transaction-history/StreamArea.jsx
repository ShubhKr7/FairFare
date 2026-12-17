import { useState, useMemo, useRef } from "react";
import { Search } from "lucide-react";
import { ExpenseCard } from "./ExpenseCard";
import { applyFilters } from "../../utils/expenseFilters";

/**
 * StreamArea component - handles the transaction timeline display
 * containing loading states, empty states, pagination skeletons, and transaction list.
 */
export const StreamArea = ({
  transactions,
  loading,
  loadingMore,
  hasMore,
  openTxMenu,
  openMenuTxId,
  menuOpenUp,
  handleShareTransaction,
  handleEditGroupExpense,
  handleDeleteGroupExpense,
  setOpenMenuTxId,
  setViewTx,
  storedUser,
  userId,
  friendId,
  getBalanceDisplay,
  netBalance,
  handleDeleteExpense,
  deleteConfirm,
  setDeleteConfirm,
  chatContainerRef,
  bottomRef,
  handleScroll,
  activeFilters = {},
  hasActiveFiltersProp = false,
}) => {
  // Check if we have active filters
  const hasActiveFilters = Boolean(
    activeFilters?.searchQuery?.trim() ||
    activeFilters?.startDate ||
    activeFilters?.endDate ||
    activeFilters?.selectedMonth ||
    hasActiveFiltersProp
  );

  return (
    <div
      ref={chatContainerRef}
      onScroll={handleScroll}
      className="flex-1 overflow-y-auto p-4 custom-scrollbar relative z-0"
    >
      <div className="max-w-3xl mx-auto space-y-6">
        {loading ? (
          <LoadingSkeleton />
        ) : transactions.length === 0 ? (
          <EmptyState hasActiveFilters={hasActiveFilters} />
        ) : (
          <>
            {/* Load-more skeleton at top */}
            {loadingMore && <LoadMoreSkeleton />}

            {/* "All caught up" indicator */}
            {!hasMore && transactions.length > 0 && <CaughtUpIndicator />}

            {/* Transaction List */}
            {transactions.map((tx) => (
              <TransactionItem
                key={tx._id}
                tx={tx}
                userId={userId}
                friendId={friendId}
                openTxMenu={openTxMenu}
                openMenuTxId={openMenuTxId}
                menuOpenUp={menuOpenUp}
                handleShareTransaction={handleShareTransaction}
                handleEditGroupExpense={handleEditGroupExpense}
                handleDeleteGroupExpense={handleDeleteGroupExpense}
                setOpenMenuTxId={setOpenMenuTxId}
                setViewTx={setViewTx}
                storedUser={storedUser}
                getBalanceDisplay={getBalanceDisplay}
                netBalance={netBalance}
                handleDeleteExpense={handleDeleteExpense}
                deleteConfirm={deleteConfirm}
                setDeleteConfirm={setDeleteConfirm}
              />
            ))}
          </>
        )}
        {/* Bottom marker for scroll-to-bottom */}
        <div ref={bottomRef} className="h-px" />
      </div>
    </div>
  );
};

// Loading skeleton for initial load
const LoadingSkeleton = () => (
  <div className="h-full flex flex-col items-center justify-center space-y-4">
    {[1, 2, 3].map((i) => (
      <div
        key={i}
        className={`w-full max-w-[70%] h-24 bg-zinc-900/50 rounded-xl border border-white/5 animate-pulse flex flex-col p-4 gap-2 ${
          i % 2 === 0 ? "self-end" : "self-start"
        }`}
      >
        <div className="w-1/3 h-3 bg-zinc-800 rounded"></div>
        <div className="w-1/2 h-2 bg-zinc-800/50 rounded"></div>
        <div className="mt-auto self-end w-1/4 h-6 bg-indigo-900/20 rounded"></div>
      </div>
    ))}
  </div>
);

// Empty state when no transactions
const EmptyState = ({ hasActiveFilters = false }) => {
  if (hasActiveFilters) {
    return (
      <div className="h-full mt-20 flex flex-col items-center justify-center opacity-50">
        <div className="w-16 h-16 rounded-2xl bg-zinc-900 border border-dashed border-zinc-700 flex items-center justify-center mb-4">
          <Search className="w-8 h-8 text-zinc-500" />
        </div>
        <p className="text-zinc-500 font-mono text-sm">NO_RESULTS</p>
        <p className="text-zinc-600 text-xs mt-1">
          No expenses match your current filters.
        </p>
      </div>
    );
  }

  return (
    <div className="h-full mt-20 flex flex-col items-center justify-center opacity-50">
      <div className="w-20 h-20 rounded-2xl bg-zinc-900 border border-dashed border-zinc-700 flex items-center justify-center mb-4">
        <span className="text-4xl">🧾</span>
      </div>
      <p className="text-zinc-500 font-mono text-sm">LEDGER_EMPTY</p>
      <p className="text-zinc-600 text-xs mt-1">
        Initialize transaction stream.
      </p>
    </div>
  );
};

// Loading skeleton for pagination
const LoadMoreSkeleton = () => (
  <div className="flex flex-col items-center gap-3 mb-6">
    {[1, 2].map((i) => (
      <div
        key={`load-more-${i}`}
        className={`w-full max-w-[70%] h-20 bg-zinc-900/50 rounded-xl border border-white/5 animate-pulse flex flex-col p-4 gap-2 ${
          i % 2 === 0 ? "self-end" : "self-start"
        }`}
      >
        <div className="w-1/3 h-3 bg-zinc-800 rounded"></div>
        <div className="w-1/2 h-2 bg-zinc-800/50 rounded"></div>
        <div className="mt-auto self-end w-1/4 h-5 bg-indigo-900/20 rounded"></div>
      </div>
    ))}
  </div>
);

// "All caught up" indicator
const CaughtUpIndicator = () => (
  <div className="flex items-center gap-3 justify-center mb-6 opacity-40">
    <div className="h-px w-12 bg-zinc-700"></div>
    <span className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest">
      Beginning of history
    </span>
    <div className="h-px w-12 bg-zinc-700"></div>
  </div>
);

// Individual transaction item component
const TransactionItem = ({
  tx,
  userId,
  friendId,
  openTxMenu,
  openMenuTxId,
  menuOpenUp,
  setOpenMenuTxId,
  handleShareTransaction,
  handleEditGroupExpense,
  handleDeleteGroupExpense,
  setViewTx,
  storedUser,
  getBalanceDisplay,
  netBalance,
  handleDeleteExpense,
  deleteConfirm,
  setDeleteConfirm,
}) => {
  const isUser = tx.paidBy._id === userId;
  const owedEntry = isUser
    ? tx.owedBy.find((o) => o.user._id === friendId)
    : tx.owedBy.find((o) => o.user._id === userId);
  const txAmount = owedEntry ? owedEntry.amount : 0;

  return (
    <ExpenseCard
      tx={tx}
      isUser={isUser}
      owedEntry={owedEntry}
      txAmount={txAmount}
      isNonGroup={!tx.group && !tx.groupName}
      openTxMenu={openTxMenu}
      openMenuTxId={openMenuTxId}
      menuOpenUp={menuOpenUp}
      setOpenMenuTxId={setOpenMenuTxId}
      handleShareTransaction={handleShareTransaction}
      handleEditGroupExpense={handleEditGroupExpense}
      handleDeleteGroupExpense={handleDeleteGroupExpense}
      setViewTx={setViewTx}
      storedUser={storedUser}
      userId={userId}
      friendId={friendId}
      getBalanceDisplay={getBalanceDisplay}
      netBalance={netBalance}
      handleDeleteExpense={handleDeleteExpense}
      deleteConfirm={deleteConfirm}
      setDeleteConfirm={setDeleteConfirm}
    />
  );
};

export default StreamArea;