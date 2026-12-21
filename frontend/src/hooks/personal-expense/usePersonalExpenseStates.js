import { useState, useRef } from "react";

/**
 * States hook for the PersonalExpense page.
 *
 * Groups all state into sub-hooks so the page can destructure by group:
 *
 * usePersonalExpenseStates() ->
 *   {
 *     useExpenses:  { transactions, totalSpending, totalCount, loading, txLoading, ...setters },
 *     usePagination:{ hasMore, loadingMore, nextCursor, ...setters },
 *     useFormState: { amount, text, ...setters },
 *     useModalState:{ successOverlay, deleteConfirm, deleteOverlay, editExpense, editForm,
 *                     openMenuTxId, menuOpenUp, menuOpenLeft, viewTx, isAtBottom, ...setters },
 *     useVoiceState:{ isListening, isProcessingVoice, ...setters },
 *     useRefs:      { chatContainerRef, bottomRef, recognitionRef },
 *     useUser:      { storedUser, setStoredUser, userId }
 *   }
 */

export const useExpenses = () => {
  const [transactions, setTransactions] = useState([]);
  const [totalSpending, setTotalSpending] = useState(0);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [txLoading, setTxLoading] = useState(true);

  return {
    transactions,
    totalSpending,
    totalCount,
    loading,
    txLoading,
    setTransactions,
    setTotalSpending,
    setTotalCount,
    setLoading,
    setTxLoading,
  };
};

export const usePagination = () => {
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [nextCursor, setNextCursor] = useState(null);

  return { hasMore, setHasMore, loadingMore, setLoadingMore, nextCursor, setNextCursor };
};

export const useFormState = () => {
  const [amount, setAmount] = useState("");
  const [text, setText] = useState("");

  return { amount, setAmount, text, setText };
};

export const useModalState = () => {
  const [successOverlay, setSuccessOverlay] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [deleteOverlay, setDeleteOverlay] = useState(null);
  const [editExpense, setEditExpense] = useState(null);
  const [editForm, setEditForm] = useState({
    description: "",
    amount: "",
    date: "",
    time: "",
  });

  // Three-dot action menu (View Screenshot / Edit / Delete)
  const [openMenuTxId, setOpenMenuTxId] = useState(null);
  const [menuOpenUp, setMenuOpenUp] = useState(false);
  const [menuOpenLeft, setMenuOpenLeft] = useState(false);

  // UPI screenshot popup: the transaction whose image is being viewed
  const [viewTx, setViewTx] = useState(null);

  // Scroll-to-bottom FAB visibility
  const [isAtBottom, setIsAtBottom] = useState(true);

  return {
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
  };
};

export const useVoiceState = () => {
  const [isListening, setIsListening] = useState(false);
  const [isProcessingVoice, setIsProcessingVoice] = useState(false);

  return { isListening, setIsListening, isProcessingVoice, setIsProcessingVoice };
};

export const useRefs = () => {
  const chatContainerRef = useRef(null);
  const bottomRef = useRef(null);
  const recognitionRef = useRef(null);

  return { chatContainerRef, bottomRef, recognitionRef };
};

export const useUser = () => {
  const [storedUser, setStoredUser] = useState(
    JSON.parse(localStorage.getItem("user")) || null
  );
  const userId = storedUser?._id;

  return { storedUser, setStoredUser, userId };
};

/**
 * Combined hook returning every state group for the PersonalExpense page.
 */
export const usePersonalExpenseStates = () => {
  // NOTE: local vars must NOT be named after the sub-hooks (useExpenses,
  // ...) — a local `const useExpenses = useExpenses()` shadows the module
  // export and throws "Cannot access 'useExpenses' before initialization"
  // (TDZ) when this function runs.
  const expenses = useExpenses();
  const pagination = usePagination();
  const formState = useFormState();
  const modalState = useModalState();
  const voiceState = useVoiceState();
  const refs = useRefs();
  const user = useUser();

  return {
    useExpenses: expenses,
    usePagination: pagination,
    useFormState: formState,
    useModalState: modalState,
    useVoiceState: voiceState,
    useRefs: refs,
    useUser: user,
  };
};

export default usePersonalExpenseStates;
