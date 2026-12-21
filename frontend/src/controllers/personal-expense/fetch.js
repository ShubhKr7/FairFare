import { useCallback } from "react";
import Cookies from "js-cookie";
import toast from "react-hot-toast";

const API_BASE = import.meta.env.VITE_API_BASE_URL;
const PAGE_SIZE = 20;

/**
 * Data-fetching controllers for the PersonalExpense page.
 *
 * useFetchData(api, navigate, setStoredUser, setTransactions,
 *              setHasMore, setNextCursor, setTotalSpending, setTotalCount,
 *              setLoading, setTxLoading)
 *   - fetchData(silent): initial load of the personal expense ledger.
 *     Syncs the local user copy, then fetches the first page.
 *
 * useLoadMoreTransactions(api, hasMore, loadingMore, nextCursor,
 *                         setLoadingMore, setTransactions, setHasMore,
 *                         setNextCursor, chatContainerRef)
 *   - loadMoreTransactions(): fetches the next page of older expenses,
 *     prepends them to the list, and preserves scroll position.
 */

export const useFetchData = (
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
) => {
  const fetchData = useCallback(
    async (silent = false) => {
      try {
        const currentUserId = Cookies.get("id");
        if (!currentUserId) {
          toast.error("User session expired. Please log in again.");
          navigate("/login");
          return;
        }

        // Sync user data
        try {
          const response = await api.get(`${API_BASE}/user/${currentUserId}`);
          if (response.status === 200) {
            setStoredUser(response.data.user);
            localStorage.setItem("user", JSON.stringify(response.data.user));
          }
        } catch (syncErr) {
          console.error("Failed to sync user data:", syncErr);
        }

        if (!silent) setLoading(false);
        if (!silent) setTxLoading(true);

        const txRes = await api.get(
          `${API_BASE}/expenses/personal?limit=${PAGE_SIZE}`
        );

        const expenses = txRes.data.expenses || [];
        // API returns newest-first; reverse for chat-style (oldest at top)
        const sorted = [...expenses].sort(
          (a, b) => new Date(a.date) - new Date(b.date)
        );
        setTransactions(sorted);
        setHasMore(txRes.data.hasMore || false);
        setNextCursor(txRes.data.nextCursor || null);
        setTotalSpending(txRes.data.totalSpending || 0);
        setTotalCount(txRes.data.totalCount || 0);
      } catch (err) {
        toast.error("Error fetching data!");
        console.error(err);
      } finally {
        setTxLoading(false);
      }
    },
    [
      api,
      navigate,
      setStoredUser,
      setTransactions,
      setHasMore,
      setNextCursor,
      setTotalSpending,
      setTotalCount,
      setLoading,
      setTxLoading,
    ]
  );

  return { fetchData };
};

export const useLoadMoreTransactions = (
  api,
  hasMore,
  loadingMore,
  nextCursor,
  setLoadingMore,
  setTransactions,
  setHasMore,
  setNextCursor,
  chatContainerRef
) => {
  const loadMoreTransactions = useCallback(
    async () => {
      if (!hasMore || loadingMore || !nextCursor) return;
      setLoadingMore(true);
      try {
        const el = chatContainerRef.current;
        const prevScrollHeight = el ? el.scrollHeight : 0;

        const txRes = await api.get(
          `${API_BASE}/expenses/personal?limit=${PAGE_SIZE}&cursor=${nextCursor}`
        );

        const olderExpenses = (txRes.data.expenses || []).sort(
          (a, b) => new Date(a.date) - new Date(b.date)
        );

        setTransactions((prev) => [...olderExpenses, ...prev]);
        setHasMore(txRes.data.hasMore || false);
        setNextCursor(txRes.data.nextCursor || null);

        requestAnimationFrame(() => {
          if (el) {
            el.scrollTop = el.scrollHeight - prevScrollHeight;
          }
        });
      } catch (err) {
        console.error("Error loading more transactions:", err);
      } finally {
        setLoadingMore(false);
      }
    },
    [
      api,
      hasMore,
      loadingMore,
      nextCursor,
      setLoadingMore,
      setTransactions,
      setHasMore,
      setNextCursor,
      chatContainerRef,
    ]
  );

  return { loadMoreTransactions };
};
