import { useCallback, useRef, useEffect } from "react";
import Cookies from "js-cookie";
import toast from "react-hot-toast";
import { guardOfflineAction, isAppOffline } from "../../utils/offlineGuard";
import {
  getFriendExpensesCache,
  saveFriendExpensesCache,
} from "../../utils/dashboardCache";

const API_BASE = import.meta.env.VITE_API_BASE_URL;
const PAGE_SIZE = 20;

/**
 * Data-fetching controllers for the transaction history page.
 *
 * useFetchData(api, navigate, friendId, setStoredUser, setFriendName,
 *              setNetBalance, setTransactions, setHasMore, setNextCursor,
 *              setActivityInfo, setLoading, searchQuery)
 *   - fetchData(initialUser, silent): initial load. Syncs the local user
 *     copy, resolves the friend, then fetches the transaction list
 *     (paginated when there is no deep-link hash).
 *
 * useLoadMoreTransactions(api, friendId, hasMore, loadingMore, nextCursor,
 *                         setLoadingMore, setTransactions, setHasMore,
 *                         setNextCursor, chatContainerRef)
 *   - loadMoreTransactions(): fetches the next page of older transactions,
 *     prepends them to the list, and preserves scroll position.
 */

export const useFetchData = (
  api,
  navigate,
  friendId,
  setStoredUser,
  setFriendName,
  setNetBalance,
  setTransactions,
  setHasMore,
  setNextCursor,
  setActivityInfo,
  setLoading,
  searchQuery = ""
) => {
  const fetchData = useCallback(
    async (initialUser, silent = false) => {
      const currentUserId = Cookies.get("id");
      try {
        if (!currentUserId) {
          toast.error("User session expired. Please log in again.");
          navigate("/log-in");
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

        const resolvedFriend = friend?.friend || { username: "Unknown" };
        setFriendName(resolvedFriend);
        setNetBalance(friend?.balance || 0);

        // Fetch remote data
        if (!silent) setLoading(true);

        const urlHash = window.location.hash.replace("#", "");
        const usePagination = !urlHash;

        // Build query params with search if provided
        const queryParams = new URLSearchParams();
        queryParams.set("limit", PAGE_SIZE);
        if (!usePagination) {
          // If deep link, don't paginate
          queryParams.delete("limit");
        }
        if (searchQuery?.trim()) {
          queryParams.set("search", searchQuery.trim());
        }

        const txRes = await api.get(
          `${API_BASE}/expenses/${currentUserId}/${friendId}?${queryParams.toString()}`
        );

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
        let activity;
        if (txRes.data.lastActive) {
          activity = { lastActive: txRes.data.lastActive };
        } else if (txRes.data.updatedAt) {
          activity = { updatedAt: txRes.data.updatedAt };
        }
        setActivityInfo(activity || null);

        // Persist the first page so the page can render offline (read-only).
        const cacheSaved = await saveFriendExpensesCache(currentUserId, friendId, {
          transactions: sortedTransactions,
          friendName: resolvedFriend,
          netBalance: friend?.balance || 0,
          activityInfo: activity || null,
        });
        if (!cacheSaved) {
          console.error("Friend transactions were fetched but not cached.");
        }
      } catch (err) {
        console.error(err);
        if ((err?.isOffline || isAppOffline()) && !silent) {
          const cached = await getFriendExpensesCache(
            currentUserId,
            friendId
          );
          if (cached) {
            setTransactions(cached.transactions || []);
            setHasMore(false);
            setNextCursor(null);
            if (cached.friendName) setFriendName(cached.friendName);
            setNetBalance(cached.netBalance || 0);
            setActivityInfo(cached.activityInfo || null);
            toast.error("You're offline — showing your last saved data.", {
              id: "offline-action",
              duration: 2000,
            });
            return;
          }
        }
        toast.error("Error fetching data!");
      } finally {
        setLoading(false);
      }
    },
    [
      api,
      navigate,
      friendId,
      setStoredUser,
      setFriendName,
      setNetBalance,
      setTransactions,
      setHasMore,
      setNextCursor,
      setActivityInfo,
      setLoading,
      searchQuery,
    ]
  );

  return { fetchData };
};

export const useLoadMoreTransactions = (
  api,
  friendId,
  hasMore,
  loadingMore,
  nextCursor,
  setLoadingMore,
  setTransactions,
  setHasMore,
  setNextCursor,
  chatContainerRef,
  searchQuery = ""
) => {
  // Synchronous in-flight lock. React state (`loadingMore`) only updates on
  // re-render, so rapid scroll events could otherwise start several
  // identical fetches from the same cursor within one frame.
  const inflightRef = useRef(false);

  const loadMoreTransactions = useCallback(
    async () => {
      if (!hasMore || loadingMore || inflightRef.current || !nextCursor) return;
      // Loading older pages is a network fetch — blocked in offline mode.
      if (!guardOfflineAction()) return;
      inflightRef.current = true;
      setLoadingMore(true);
      try {
        const currentUserId = Cookies.get("id");
        const el = chatContainerRef.current;
        const prevScrollHeight = el ? el.scrollHeight : 0;

        const queryParams = new URLSearchParams();
        queryParams.set("limit", PAGE_SIZE);
        queryParams.set("cursor", nextCursor);
        if (searchQuery?.trim()) {
          queryParams.set("search", searchQuery.trim());
        }
        const txRes = await api.get(
          `${API_BASE}/expenses/${currentUserId}/${friendId}?${queryParams.toString()}`
        );

        const olderTransactions = txRes.data.expenses
          .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
          .reverse();

        // Dedupe defensively: never add an _id that's already in the list
        setTransactions((prev) => {
          const seen = new Set(prev.map((t) => t._id));
          const fresh = olderTransactions.filter((t) => !seen.has(t._id));
          return fresh.length ? [...fresh, ...prev] : prev;
        });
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
        inflightRef.current = false;
        setLoadingMore(false);
      }
    },
    [
      api,
      friendId,
      hasMore,
      loadingMore,
      nextCursor,
      setLoadingMore,
      setTransactions,
      setHasMore,
      setNextCursor,
      chatContainerRef,
      searchQuery,
    ]
  );

  return { loadMoreTransactions };
};
