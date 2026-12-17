import { useEffect, useState, useRef } from "react";
import Cookies from "js-cookie";

/**
 * Custom hook that owns ALL useState and useRef for TransactionHistory page.
 * The page component receives everything through returned values — zero useState live on it.
 *
 * Structure: useTransactionStates() returns an object with:
 *   - useTransactions: tx list, setter, pagination
 *   - useFriendState: friend name, balance
 *   - useFormState: amount, text
 *   - useLoadingState: loading spinner
 *   - useActivityInfoState: last active info
 *   - useModalState: all modal open/close states
 *   - useFilterState: filter state for expenses
 *   - useRefs: chatContainerRef, bottomRef
 *   - useUserId: authenticated user id
 */

// --- useUserId ---
export const useUserId = () => {
  const [userId, setUserId] = useState(() => {
    const stored = localStorage.getItem("user");
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        return parsed._id || parsed.id || null;
      } catch {
        return null;
      }
    }
    return null;
  });

  useEffect(() => {
    const currentUserId = Cookies.get("id");
    if (currentUserId) {
      setUserId(currentUserId);
    }
  }, []);

  return { userId, setUserId };
};

// --- useTransactions ---
export const useTransactions = (initialTransactions = []) => {
  const [transactions, setTransactions] = useState(initialTransactions);
  const [hasMore, setHasMore] = useState(false);
  const [nextCursor, setNextCursor] = useState(null);
  const [loadingMore, setLoadingMore] = useState(false);

  return {
    transactions,
    setTransactions,
    hasMore,
    setHasMore,
    loadingMore,
    setLoadingMore,
    nextCursor,
    setNextCursor,
  };
};

// --- useFriendState ---
export const useFriendState = () => {
  const [friendName, setFriendName] = useState({ username: "Select a friend" });
  const [netBalance, setNetBalance] = useState(0);

  return {
    friendName,
    setFriendName,
    netBalance,
    setNetBalance,
  };
};

// --- useFormState ---
export const useFormState = () => {
  const [amount, setAmount] = useState("");
  const [text, setText] = useState("");

  return {
    amount,
    setAmount,
    text,
    setText,
  };
};

// --- useLoadingState ---
export const useLoadingState = () => {
  const [loading, setLoading] = useState(true);

  return {
    loading,
    setLoading,
  };
};

// --- useActivityInfoState ---
export const useActivityInfoState = () => {
  const [activityInfo, setActivityInfo] = useState(null);

  return {
    activityInfo,
    setActivityInfo,
  };
};

// --- useModalState ---
export const useModalState = () => {
  const [isMobile, setIsMobile] = useState(window.innerWidth < 640);
  const [isAtBottom, setIsAtBottom] = useState(true);
  const [storedUser, setStoredUser] = useState(
    () => JSON.parse(localStorage.getItem("user")) || null
  );
  const [showConfirm, setShowConfirm] = useState(false);
  const [showPaidConfirm, setShowPaidConfirm] = useState(false);
  const [showReceivedConfirm, setShowReceivedConfirm] = useState(false);
  const [showReminderConfirm, setShowReminderConfirm] = useState(false);
  const [successOverlay, setSuccessOverlay] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [deleteSuccessOverlay, setDeleteSuccessOverlay] = useState(false);
  const [openMenuTxId, setOpenMenuTxId] = useState(null);
  const [menuOpenUp, setMenuOpenUp] = useState(false);
  const [viewTx, setViewTx] = useState(null);

  return {
    isMobile,
    setIsMobile,
    isAtBottom,
    setIsAtBottom,
    storedUser,
    setStoredUser,
    showConfirm,
    setShowConfirm,
    showPaidConfirm,
    setShowPaidConfirm,
    showReceivedConfirm,
    setShowReceivedConfirm,
    showReminderConfirm,
    setShowReminderConfirm,
    successOverlay,
    setSuccessOverlay,
    deleteConfirm,
    setDeleteConfirm,
    deleteSuccessOverlay,
    setDeleteSuccessOverlay,
    openMenuTxId,
    setOpenMenuTxId,
    menuOpenUp,
    setMenuOpenUp,
    viewTx,
    setViewTx,
  };
};

// --- useRefs ---
export const useRefs = () => {
  const chatContainerRef = useRef(null);
  const bottomRef = useRef(null);
  const filterRef = useRef(null);

  return {
    chatContainerRef,
    bottomRef,
    filterRef,
  };
}

// --- useFilterState ---
export const useFilterState = () => {
  const [activeFilters, setActiveFilters] = useState({
    searchQuery: "",
    startDate: "",
    endDate: "",
    selectedMonth: ""
  });

  const handleApplyFilters = (filters) => {
    setActiveFilters(filters);
  };

  const handleClearAllFilters = () => {
    setActiveFilters({
      searchQuery: "",
      startDate: "",
      endDate: "",
      selectedMonth: ""
    });
  };

  const hasActiveFilters = Boolean(
    activeFilters.searchQuery?.trim() ||
    activeFilters.startDate ||
    activeFilters.endDate ||
    activeFilters.selectedMonth
  );

  return {
    activeFilters,
    setActiveFilters,
    handleApplyFilters,
    handleClearAllFilters,
    hasActiveFilters
  };
};

// --- Combined hook ---
export const useTransactionStates = () => {
  const userIdState = useUserId();
  const { transactions, setTransactions, hasMore, setHasMore, loadingMore, setLoadingMore, nextCursor, setNextCursor } = useTransactions();
  const { friendName, setFriendName, netBalance, setNetBalance } = useFriendState();
  const { amount, setAmount, text, setText } = useFormState();
  const { loading, setLoading } = useLoadingState();
  const { activityInfo, setActivityInfo } = useActivityInfoState();
  const {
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
  } = useModalState();
  const { chatContainerRef, bottomRef, filterRef } = useRefs();
  const { activeFilters, setActiveFilters, handleApplyFilters, handleClearAllFilters, hasActiveFilters } = useFilterState();

  return {
    // Transactions
    useTransactions: { transactions, setTransactions, hasMore, setHasMore, loadingMore, setLoadingMore, nextCursor, setNextCursor },
    // Friend state
    useFriendState: { friendName, setFriendName, netBalance, setNetBalance },
    // Form state
    useFormState: { amount, setAmount, text, setText },
    // Loading state
    useLoadingState: { loading, setLoading },
    // Activity info
    useActivityInfoState: { activityInfo, setActivityInfo },
    // Modal state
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
    // Refs
    useRefs: { chatContainerRef, bottomRef, filterRef },
    // User id
    useUserId: userIdState,
    // Filter state
    useFilterState: { activeFilters, setActiveFilters, handleApplyFilters, handleClearAllFilters, hasActiveFilters },
  };
};