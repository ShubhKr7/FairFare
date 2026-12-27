import { MoreVertical as MoreVerticalIcon, Pencil, Image as ImageIcon, Trash2, Forward } from "lucide-react";
import { motion } from "framer-motion";
import { guardOfflineAction } from "../../utils/offlineGuard";

export const ExpenseCard = ({
  tx,
  isUser,
  owedEntry,
  txAmount,
  isNonGroup,
  openTxMenu,
  openMenuTxId,
  menuOpenUp,
  setOpenMenuTxId,
  handleShareTransaction,
  handleEditGroupExpense,
  handleDeleteGroupExpense,
  setViewTx,
  storedUser,
  userId,
  friendId,
  getBalanceDisplay,
  netBalance,
  handleDeleteExpense,
  deleteConfirm,
  setDeleteConfirm,
  loading,
}) => {
  const { username, profilePhotoUrl } = friendId
    ? { username: "Friend", profilePhotoUrl: null } // placeholder - actual data comes from parent
    : {};

  return (
    <div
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
              openTxMenu ? "bg-zinc-800 text-white border-indigo-500/50 opacity-100"
                : "bg-zinc-800/80 text-zinc-400 hover:text-white hover:bg-zinc-700/80 border-white/5 opacity-60 group-hover:opacity-100"
            }`}
            title="Expense Actions (Share / Delete)"
            aria-label="Expense Actions"
          >
            <MoreVerticalIcon className="w-3.5 h-3.5" />
          </button>

          {openMenuTxId === tx._id && (
            <div
              className={`absolute z-50 ${
                menuOpenUp ? "bottom-full mb-1.5" : "top-full mt-1.5"
              } left-0 w-48 bg-zinc-900/95 border border-white/10 rounded-xl shadow-2xl p-1.5 backdrop-blur-xl animate-in fade-in zoom-in-95 duration-150`}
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
                    if (!guardOfflineAction(e)) return;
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
                  handleShareTransaction(tx._id, txAmount, tx.paidBy._id === userId ? storedUser?.upiId : tx.paidBy?.upiId);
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
              openTxMenu ? "bg-zinc-800 text-white border-indigo-500/50 opacity-100"
                : "bg-zinc-800/80 text-zinc-400 hover:text-white hover:bg-zinc-700/80 border-white/5 opacity-60 group-hover:opacity-100"
            }`}
            title="Group Expense Actions (Edit / Delete)"
            aria-label="Group Expense Actions"
          >
            <MoreVerticalIcon className="w-3.5 h-3.5" />
          </button>

          {openMenuTxId === tx._id && (
            <div
              className={`absolute z-50 ${
                menuOpenUp ? "bottom-full mb-1.5" : "top-full mt-1.5"
              } left-0 w-48 bg-zinc-900/95 border border-white/10 rounded-xl shadow-2xl p-1.5 backdrop-blur-xl animate-in fade-in zoom-in-95 duration-150`}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-2.5 py-1 text-[10px] font-bold text-zinc-400 uppercase tracking-wider border-b border-white/5 mb-1 truncate flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 shrink-0"></span>
                <span className="truncate">{tx.groupName || "Group Expense"}</span>
              </div>
              {tx.imageUrl && (
                <button
                  type="button"
                  onClick={(e) => {
                    if (!guardOfflineAction(e)) return;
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
              ₹{txAmount.toFixed(2)}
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
              openTxMenu ? "bg-zinc-800 text-white border-indigo-500/50 opacity-100"
                : "bg-zinc-800/80 text-zinc-400 hover:text-white hover:bg-zinc-700/80 border-white/5 opacity-60 group-hover:opacity-100"
            }`}
            title="Expense Actions (Share / Delete)"
            aria-label="Expense Actions"
          >
            <MoreVerticalIcon className="w-3.5 h-3.5" />
          </button>

          {openMenuTxId === tx._id && (
            <div
              className={`absolute z-50 ${
                menuOpenUp ? "bottom-full mb-1.5" : "top-full mt-1.5"
              } right-0 w-48 bg-zinc-900/95 border border-white/10 rounded-xl shadow-2xl p-1.5 backdrop-blur-xl animate-in fade-in zoom-in-95 duration-150`}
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
                    if (!guardOfflineAction(e)) return;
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
                  handleShareTransaction(tx._id, txAmount, tx.paidBy._id === userId ? storedUser?.upiId : tx.paidBy?.upiId);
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
              openTxMenu ? "bg-zinc-800 text-white border-indigo-500/50 opacity-100"
                : "bg-zinc-800/80 text-zinc-400 hover:text-white hover:bg-zinc-700/80 border-white/5 opacity-60 group-hover:opacity-100"
            }`}
            title="Group Expense Actions (Edit / Delete)"
            aria-label="Group Expense Actions"
          >
            <MoreVerticalIcon className="w-3.5 h-3.5" />
          </button>

          {openMenuTxId === tx._id && (
            <div
              className={`absolute z-50 ${
                menuOpenUp ? "bottom-full mb-1.5" : "top-full mt-1.5"
              } right-0 w-48 bg-zinc-900/95 border border-white/10 rounded-xl shadow-2xl p-1.5 backdrop-blur-xl animate-in fade-in zoom-in-95 duration-150`}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-2.5 py-1 text-[10px] font-bold text-zinc-400 uppercase tracking-wider border-b border-white/5 mb-1 truncate flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 shrink-0"></span>
                <span className="truncate">{tx.groupName || "Group Expense"}</span>
              </div>
              {tx.imageUrl && (
                <button
                  type="button"
                  onClick={(e) => {
                    if (!guardOfflineAction(e)) return;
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
};

export default ExpenseCard;