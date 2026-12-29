import { useCallback } from "react";
import Cookies from "js-cookie";
import toast from "react-hot-toast";
import {
  getPersonalExpensesCache,
  savePersonalExpensesCache,
} from "../../utils/dashboardCache";
import { guardOfflineAction, isAppOffline } from "../../utils/offlineGuard";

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
      const currentUserId = Cookies.get("id");
      try {
        if (!currentUserId) {
          toast.error("User session expired. Please log in again.");
          navigate("/log-in");
          return;
        }

        // Sync user data
        let syncedUser = null;
        try {
          const response = await api.get(`${API_BASE}/user/${currentUserId}`);
          if (response.status === 200) {
            syncedUser = response.data.user;
            setStoredUser(syncedUser);
            localStorage.setItem("user", JSON.stringify(syncedUser));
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

        // Persist the first page for offline read-only viewing
        const cacheSaved = await savePersonalExpensesCache(currentUserId, {
          transactions: sorted,
          totalSpending: txRes.data.totalSpending || 0,
          totalCount: txRes.data.totalCount || 0,
          serverUserId: syncedUser?._id,
        });
        if (!cacheSaved) {
          console.error("Personal expenses were fetched but not cached.");
        }
      } catch (err) {
        console.error(err);
        if ((err?.isOffline || isAppOffline()) && !silent) {
          const cached = await getPersonalExpensesCache(currentUserId);
          if (cached) {
            setTransactions(cached.transactions || []);
            setHasMore(false);
            setNextCursor(null);
            setTotalSpending(cached.totalSpending || 0);
            setTotalCount(cached.totalCount || 0);
            toast.error(
              "You're offline — showing your last saved data.",
              { id: "offline-action", duration: 2000 }
            );
            return;
          }
        }
        toast.error("Error fetching data!");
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
      // Loading older pages is a network fetch — blocked in offline mode
      if (!guardOfflineAction()) return;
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
