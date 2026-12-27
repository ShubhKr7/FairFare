import { MoreVertical, Pencil, Trash2, Image as ImageIcon } from "lucide-react";
import { guardOfflineAction } from "../../utils/offlineGuard";

/**
 * The main scrollable stream of the personal expense ledger.
 *
 * Renders one of:
 *  - loading skeletons (txLoading / loading)
 *  - empty state
 *  - the transaction list (with load-more skeletons at the top and a
 *    "beginning of history" marker when pagination is exhausted)
 *
 * Each transaction is an ExpenseBubble (digital receipt card) with a
 * three-dot action menu.
 *
 * Props: {
 *   chatContainerRef, bottomRef, handleScroll,
 *   txLoading, loading, transactions,
 *   loadingMore, hasMore,
 *   openMenuTxId, menuOpenUp, menuOpenLeft,
 *   openTxMenu, closeTxMenu,
 *   setViewTx, openEdit, confirmDelete
 * }
 */

const LoadingSkeleton = () => (
  <div className="h-full flex flex-col items-center justify-center space-y-4">
    {[1, 2, 3].map((i) => (
      <div
        key={i}
        className="w-full max-w-[70%] h-24 bg-zinc-900/50 rounded-xl border border-white/5 animate-pulse flex flex-col p-4 gap-2 self-end"
      >
        <div className="w-1/3 h-3 bg-zinc-800 rounded"></div>
        <div className="w-1/2 h-2 bg-zinc-800/50 rounded"></div>
        <div className="mt-auto self-end w-1/4 h-6 bg-indigo-900/20 rounded"></div>
      </div>
    ))}
  </div>
);

const EmptyState = () => (
  <div className="h-full mt-20 flex flex-col items-center justify-center opacity-50">
    <div className="w-20 h-20 rounded-2xl bg-zinc-900 border border-dashed border-zinc-700 flex items-center justify-center mb-4">
      <span className="text-4xl">🧾</span>
    </div>
    <p className="text-zinc-500 font-mono text-sm">LEDGER_EMPTY</p>
    <p className="text-zinc-600 text-xs mt-1">
      Initialize your personal expense stream.
    </p>
  </div>
);

const LoadMoreSkeleton = () => (
  <div className="flex flex-col items-center gap-3 mb-6">
    {[1, 2].map((i) => (
      <div
        key={`load-more-${i}`}
        className="w-full max-w-[70%] h-20 bg-zinc-900/50 rounded-xl border border-white/5 animate-pulse flex flex-col p-4 gap-2 self-end"
      >
        <div className="w-1/3 h-3 bg-zinc-800 rounded"></div>
        <div className="w-1/2 h-2 bg-zinc-800/50 rounded"></div>
        <div className="mt-auto self-end w-1/4 h-5 bg-indigo-900/20 rounded"></div>
      </div>
    ))}
  </div>
);

const CaughtUpIndicator = () => (
  <div className="flex items-center gap-3 justify-center mb-6 opacity-40">
    <div className="h-px w-12 bg-zinc-700"></div>
    <span className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest">
      Beginning of history
    </span>
    <div className="h-px w-12 bg-zinc-700"></div>
  </div>
);

/** Digital receipt card with its three-dot action menu. */
const ExpenseBubble = ({
  tx,
  openMenuTxId,
  menuOpenUp,
  menuOpenLeft,
  openTxMenu,
  closeTxMenu,
  setViewTx,
  openEdit,
  confirmDelete,
}) => (
  <div
    className={`relative flex w-full items-center group justify-end animate-in slide-in-from-bottom-2 duration-500 ${
      openMenuTxId === tx._id ? "z-50" : "z-0"
    }`}
  >
    {/* Digital Receipt Bubble - always right-aligned */}
    <div className="relative max-w-[85%] sm:max-w-xs">
      {/* Connector */}
      <div className="absolute top-4 w-2 h-[1px] -right-2 bg-indigo-500/50"></div>

      <div className="relative p-4 rounded-xl border backdrop-blur-md shadow-lg transition-all duration-300 bg-indigo-950/30 border-indigo-500/30 rounded-tr-sm hover:border-indigo-500/50">
        {/* Header: Title & Date */}
        <div className="flex justify-between items-start gap-4 mb-2 border-b border-white/5 pb-2">
          <span className="text-sm font-bold truncate text-indigo-200">
            {tx.title || tx.description || "Untitled Expense"}
          </span>
          <div className="flex justify-between items-start gap-1">
            <span className="text-[10px] font-mono text-zinc-500 whitespace-nowrap pt-0.5">
              {new Date(tx.date).toLocaleDateString([])}
            </span>
            <span className="text-[10px] font-mono text-zinc-500 whitespace-nowrap pt-0.5">
              {new Date(tx.date).toLocaleTimeString([])}
            </span>
          </div>
        </div>

        {/* Content: Amount */}
        <div className="flex justify-between items-end">
          <div className="flex flex-col mr-2">
            <span className="text-[10px] text-zinc-500 uppercase tracking-wider mb-0.5">
              You Paid
            </span>
          </div>
          <div className="text-2xl font-mono font-medium tracking-tight text-indigo-400">
            ₹{tx.amount.toFixed(2)}
          </div>
        </div>

        {/* Action menu (View Screenshot / Edit / Delete) */}
        <div className="absolute -left-12 top-1/2 -translate-y-1/2">
          <button
            type="button"
            onClick={(e) => openTxMenu(e, tx)}
            className={`p-2 rounded-lg border transition-all ${
              openMenuTxId === tx._id
                ? "bg-zinc-800 text-white border-indigo-500/50 opacity-100"
                : "bg-zinc-800/80 text-zinc-400 hover:text-white hover:bg-zinc-700/80 border-white/5 opacity-60 group-hover:opacity-100"
            }`}
            title="Expense Actions"
            aria-label="Expense Actions"
          >
            <MoreVertical className="w-3.5 h-3.5" />
          </button>

          {openMenuTxId === tx._id && (
            <div
              className={`absolute z-50 ${menuOpenUp ? "bottom-full mb-1.5" : "top-full mt-1.5"} ${
                menuOpenLeft ? "left-0" : "right-0"
              } w-48 bg-zinc-800 border border-zinc-700 rounded-xl shadow-2xl p-3`}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-2.5 py-1 text-[10px] font-bold text-zinc-400 uppercase tracking-wider border-b border-white/5 mb-1 truncate flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 shrink-0"></span>
                <span className="truncate">{tx.title || "Expense"}</span>
              </div>
              {tx.imageUrl && (
                <button
                  type="button"
                  onClick={(e) => {
                    // Screenshot loads from the remote CDN — blocked offline
                    if (!guardOfflineAction(e)) return;
                    closeTxMenu();
                    setViewTx(tx);
                  }}
                  className="w-full flex items-center gap-2 px-2.5 py-2 text-xs font-medium text-zinc-200 hover:text-white hover:bg-white/5 rounded-lg transition-colors text-left"
                >
                  <ImageIcon className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                  View Screenshot
                </button>
              )}
              <button
                type="button"
                onClick={(e) => {
                  closeTxMenu();
                  openEdit(e, tx);
                }}
                className="w-full flex items-center gap-2 px-2.5 py-2 text-xs font-medium text-zinc-200 hover:text-white hover:bg-white/5 rounded-lg transition-colors text-left"
              >
                <Pencil className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                Edit
              </button>
              <button
                type="button"
                onClick={(e) => {
                  closeTxMenu();
                  confirmDelete(e, tx);
                }}
                className="w-full flex items-center gap-2 px-2.5 py-2 text-xs font-medium text-zinc-200 hover:text-white hover:bg-white/5 rounded-lg transition-colors text-left"
              >
                <Trash2 className="w-3.5 h-3.5 text-red-400 shrink-0" />
                Delete
              </button>
            </div>
          )}
        </div>

        {/* Corner Decoration */}
        <div className="absolute bottom-0 right-0 w-3 h-3 border-b border-l border-indigo-500/30 rounded-bl-lg"></div>
      </div>
    </div>
  </div>
);

export const StreamArea = ({
  chatContainerRef,
  bottomRef,
  handleScroll,
  txLoading,
  loading,
  transactions,
  loadingMore,
  hasMore,
  openMenuTxId,
  menuOpenUp,
  menuOpenLeft,
  openTxMenu,
  closeTxMenu,
  setViewTx,
  openEdit,
  confirmDelete,
}) => {
  return (
    <div
      ref={chatContainerRef}
      onScroll={handleScroll}
      className="flex-1 overflow-y-auto p-4 custom-scrollbar relative z-0"
    >
      <div className="max-w-3xl mx-auto space-y-6">
        {txLoading || loading ? (
          <LoadingSkeleton />
        ) : transactions.length === 0 ? (
          <EmptyState />
        ) : (
          <>
            {/* Load more skeleton at top */}
            {loadingMore && <LoadMoreSkeleton />}

            {/* Beginning of history indicator */}
            {!hasMore && transactions.length > 0 && !loadingMore && (
              <CaughtUpIndicator />
            )}

            {transactions.map((tx) => (
              <ExpenseBubble
                key={tx._id}
                tx={tx}
                openMenuTxId={openMenuTxId}
                menuOpenUp={menuOpenUp}
                menuOpenLeft={menuOpenLeft}
                openTxMenu={openTxMenu}
                closeTxMenu={closeTxMenu}
                setViewTx={setViewTx}
                openEdit={openEdit}
                confirmDelete={confirmDelete}
              />
            ))}
            <div ref={bottomRef} />
          </>
        )}
      </div>
    </div>
  );
};

export default StreamArea;
