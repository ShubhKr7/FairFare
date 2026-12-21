import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../utils/api";
import { usePersonalExpenseStates } from "../hooks/personal-expense/usePersonalExpenseStates";
import {
  useFetchData,
  useLoadMoreTransactions,
  useScroll,
  useAddExpense,
  useConfirmDelete,
  useDeleteExpense,
  useOpenEdit,
  useSaveEditExpense,
  useTxMenu,
  useVoice,
  usePersonalExpenseEffects,
} from "../controllers/personal-expense";
import {
  SuccessOverlay,
  DeleteOverlay,
  Header,
  StreamArea,
  CommandBar,
  DeleteConfirmModal,
  EditExpenseModal,
  VoiceListening,
  VoiceProcessing,
} from "../components/personal-expense";
import ScreenshotModal from "../components/ScreenshotModal";

/**
 * Personal Expense page (refactored).
 *
 * The page owns only state + wiring; every piece of UI lives in
 * `components/personal-expense/` and every behavior in
 * `controllers/personal-expense/`.
 */
const PersonalExpense = () => {
  const navigate = useNavigate();

  const {
    useExpenses,
    usePagination,
    useFormState,
    useModalState,
    useVoiceState,
    useRefs,
    useUser,
  } = usePersonalExpenseStates();

  const {
    transactions,
    setTransactions,
    totalSpending,
    setTotalSpending,
    totalCount,
    setTotalCount,
    loading,
    setLoading,
    txLoading,
    setTxLoading,
  } = useExpenses;

  const { hasMore, setHasMore, loadingMore, setLoadingMore, nextCursor, setNextCursor } =
    usePagination;

  const { amount, setAmount, text, setText } = useFormState;

  const {
    successOverlay,
    setSuccessOverlay,
    deleteConfirm,
    setDeleteConfirm,
    deleteOverlay,
    setDeleteOverlay,
    editExpense,
    setEditExpense,
    editForm,
    setEditForm,
    openMenuTxId,
    setOpenMenuTxId,
    menuOpenUp,
    setMenuOpenUp,
    menuOpenLeft,
    setMenuOpenLeft,
    viewTx,
    setViewTx,
    isAtBottom,
    setIsAtBottom,
  } = useModalState;

  const { isListening, setIsListening, isProcessingVoice, setIsProcessingVoice } =
    useVoiceState;

  const { chatContainerRef, bottomRef, recognitionRef } = useRefs;

  const { storedUser, setStoredUser } = useUser;

  const handleScrollTop = () => {
    window.scrollTo({ top: 0, left: 0, behavior: "smooth" });
  };

  const { fetchData } = useFetchData(
    api,
    navigate,
    setStoredUser,
    setTransactions,
    setHasMore,
    setNextCursor,
    setTotalSpending,
    setTotalCount,
    setLoading,
    setTxLoading
  );

  const { loadMoreTransactions } = useLoadMoreTransactions(
    api,
    hasMore,
    loadingMore,
    nextCursor,
    setLoadingMore,
    setTransactions,
    setHasMore,
    setNextCursor,
    chatContainerRef
  );

  const { handleScroll, scrollToBottom } = useScroll(
    chatContainerRef,
    bottomRef,
    hasMore,
    loadingMore,
    loadMoreTransactions,
    setIsAtBottom
  );

  const { handleAddExpense } = useAddExpense(
    api,
    amount,
    text,
    setSuccessOverlay,
    setAmount,
    setText,
    setTransactions,
    setTotalSpending,
    setTotalCount,
    setLoading,
    scrollToBottom
  );

  const { confirmDelete } = useConfirmDelete(setDeleteConfirm);

  const { deleteExpense } = useDeleteExpense(
    api,
    deleteConfirm,
    setDeleteConfirm,
    setTransactions,
    setTotalSpending,
    setTotalCount,
    setDeleteOverlay
  );

  const { openEdit } = useOpenEdit(setEditExpense, setEditForm);

  const { saveEditExpense } = useSaveEditExpense(
    api,
    editExpense,
    editForm,
    setTransactions,
    setTotalSpending,
    setSuccessOverlay,
    setDeleteOverlay,
    setEditExpense
  );

  const { openTxMenu, closeTxMenu } = useTxMenu(
    chatContainerRef,
    openMenuTxId,
    setOpenMenuTxId,
    menuOpenUp,
    setMenuOpenUp,
    menuOpenLeft,
    setMenuOpenLeft
  );

  const { handleStopListening, handleVoiceInput } = useVoice(
    api,
    recognitionRef,
    setIsListening,
    setIsProcessingVoice,
    setAmount,
    setText
  );

  usePersonalExpenseEffects(
    fetchData,
    transactions,
    txLoading,
    chatContainerRef,
    handleScroll,
    scrollToBottom,
    handleScrollTop
  );

  return (
    <div className="flex flex-col h-screen bg-zinc-950 text-zinc-100 font-sans selection:bg-indigo-500/30 overflow-hidden relative">
      {/* --- BACKGROUND FX --- */}
      <div className="fixed inset-0 pointer-events-none z-0 opacity-[0.03] bg-[url('https://grainy-gradients.vercel.app/noise.svg')]"></div>
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[300px] bg-indigo-900/20 blur-[120px] pointer-events-none"></div>

      <SuccessOverlay successOverlay={successOverlay} setSuccessOverlay={setSuccessOverlay} />
      <DeleteOverlay deleteOverlay={deleteOverlay} setDeleteOverlay={setDeleteOverlay} />

      <Header navigate={navigate} storedUser={storedUser} totalCount={totalCount} />

      <StreamArea
        chatContainerRef={chatContainerRef}
        bottomRef={bottomRef}
        handleScroll={handleScroll}
        txLoading={txLoading}
        loading={loading}
        transactions={transactions}
        loadingMore={loadingMore}
        hasMore={hasMore}
        openMenuTxId={openMenuTxId}
        menuOpenUp={menuOpenUp}
        menuOpenLeft={menuOpenLeft}
        openTxMenu={openTxMenu}
        closeTxMenu={closeTxMenu}
        setViewTx={setViewTx}
        openEdit={openEdit}
        confirmDelete={confirmDelete}
      />

      <CommandBar
        isAtBottom={isAtBottom}
        scrollToBottom={scrollToBottom}
        amount={amount}
        setAmount={setAmount}
        text={text}
        setText={setText}
        handleAddExpense={handleAddExpense}
        loading={loading}
        handleVoiceInput={handleVoiceInput}
        isListening={isListening}
        isProcessingVoice={isProcessingVoice}
      />

      <DeleteConfirmModal
        deleteConfirm={deleteConfirm}
        setDeleteConfirm={setDeleteConfirm}
        deleteExpense={deleteExpense}
      />

      <EditExpenseModal
        editExpense={editExpense}
        setEditExpense={setEditExpense}
        editForm={editForm}
        setEditForm={setEditForm}
        saveEditExpense={saveEditExpense}
      />

      <ScreenshotModal tx={viewTx} onClose={() => setViewTx(null)} />

      <VoiceListening
        isListening={isListening}
        recognitionRef={recognitionRef}
        setIsListening={setIsListening}
        handleStopListening={handleStopListening}
      />

      <VoiceProcessing isProcessingVoice={isProcessingVoice} />
    </div>
  );
};

export default PersonalExpense;
