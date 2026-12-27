import { useState, useEffect, useMemo, Suspense, lazy } from "react";
import Cookies from "js-cookie";
import { useDashboardData, useFriendBalances } from "../hooks/useDashboardData";
import TripsSection from "./TripsSection";
import FairFareCard from "./FairFareCard";
import TopNavbar from "./TopNavbar";
import NotificationBanner from "./NotificationBanner";
import { requestNotificationPermission } from "../../notifications";
import api from "../utils/api";
import QuickActions from "./QuickActions";
import UpiScreenshotExpensePopup from "../features/upi-screenshot-expense/UpiScreenshotExpensePopup";
import { motion } from "framer-motion";

// Code split below-fold components
const FriendsSectionLazy = lazy(() => import("./friendsSection"));
const RecentExpensesLazy = lazy(() => import("./RecentExpenses"));
import {
  getDashboardSnapshot,
  saveDashboardSnapshot, updateTripSnapshot,
  savePersonalExpensesCache,
  saveFriendExpensesCache,
} from "../utils/dashboardCache";
import { guardOfflineAction } from "../utils/offlineGuard";
import { getPendingSharedImage, clearPendingSharedImage } from "../utils/sharedScreenshot";

const handleScrollTop = () => {
  window.scrollTo({
    top: 0,
    left: 0,
    behavior: "smooth",
  });
};

// Stagger container — children animate one after another
const stagger = {
  hidden: {},
  show: {
    transition: {
      staggerChildren: 0.12,
      delayChildren: 0.05,
    },
  },
};

// Each card pops in with spring overshoot + slides up
const popIn = {
  hidden: { opacity: 0, scale: 0.92, y: 20 },
  show: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: {
      type: "spring",
      stiffness: 260,
      damping: 22,
    },
  },
};

// Header slides down with a gentle spring
const headerDrop = {
  hidden: { opacity: 0, y: -24 },
  show: {
    opacity: 1,
    y: 0,
    transition: {
      type: "spring",
      stiffness: 200,
      damping: 20,
    },
  },
};

const Dashboard = () => {
  const [isMobile, setIsMobile] = useState(false);
  const [showQuickExpense, setShowQuickExpense] = useState(false);
  const [userFromStorage, setUserFromStorage] = useState(null);
  // Image shared into FairFare from Android's native share menu (stashed in
  // IndexedDB by the service worker before navigation). Handed to the UPI
  // screenshot popup so it converges on the same AI workflow as a manual pick.
  const [sharedImageFile, setSharedImageFile] = useState(null);
  const API_BASE = import.meta.env.VITE_API_BASE_URL;

  // Fetch dashboard data using React Query (single request, cached)
  const { data: dashboardData, refetch } = useDashboardData();

  // Get user from dashboard data or localStorage fallback
  const user = dashboardData?.user || userFromStorage;

  // Fetch friend balances with optimized polling (15s instead of 2s)
  const { data: friendBalances } = useFriendBalances(user?._id, !!user);

  // Merge polled friend balances onto user.friends for child sections
  const userWithBalances = useMemo(() => {
    if (!user) return null;
    if (!Array.isArray(friendBalances) || !user.friends) return user;

    const updatedFriends = user.friends.map((friend) => {
      const updatedFriend = friendBalances.find(
        (data) => data?.friendId?.toString() === friend?.friend?._id?.toString()
      );
      if (!updatedFriend) return friend;

      return {
        ...friend,
        balance: updatedFriend.balance ?? friend.balance,
        friend: {
          ...friend.friend,
          username: updatedFriend.username ?? friend.friend.username,
          profilePhotoUrl:
            updatedFriend.profilePhotoUrl ?? friend.friend.profilePhotoUrl,
        },
      };
    });

    return { ...user, friends: updatedFriends };
  }, [user, friendBalances]);

  // Keep the same three trips displayed on the dashboard ready for offline
  // viewing. Seed their meta immediately, then cache fresh meta and the latest
  // expenses while online.
  useEffect(() => {
    const groups = user?.groups;
    if (!Array.isArray(groups) || groups.length === 0) return;

    const topTrips = groups.slice(0, 3);
    console.log(`[Dashboard] Prefetching meta for ${topTrips.length} trips`);

    topTrips.forEach((g) => {
      const tripId = String(g?._id || g?.groupId || g);
      if (!tripId || tripId === "[object Object]") return;

      const seedMembers = (Array.isArray(g.members) ? g.members : []).map((m) =>
        m && typeof m === "object"
          ? {
              _id: m._id,
              username: m.username,
              profilePhotoUrl: m.profilePhotoUrl || null,
            }
          : { _id: m }
      );

      // 1. Seed from current dashboard data (meta only)
      void updateTripSnapshot(tripId, { group: g, members: seedMembers });

      // 2. Enrich with full meta and latest expenses if online.
      if (typeof navigator !== "undefined" && navigator.onLine) {
        api
          .get(`${API_BASE}/group/get-group/${tripId}`)
          .then((res) => {
            const members = (res.data?.members || []).map((m) => ({
              _id: m._id,
              username: m.username,
              profilePhotoUrl: m.profilePhotoUrl || null,
            }));
            void updateTripSnapshot(tripId, { group: res.data, members });
          })
          .catch((e) =>
            console.warn(`Trip meta enrichment failed for ${tripId}:`, e)
          );

        api
          .get(`${API_BASE}/group/${tripId}/expenses`, {
            params: { limit: 50 },
          })
          .then((res) => {
            void updateTripSnapshot(tripId, {
              expenses: res.data?.expenses || [],
            });
          })
          .catch((e) =>
            console.warn(`Trip expense prefetch failed for ${tripId}:`, e)
          );
      }
    });
    // Key on the resolved user's groups to catch both the online payload and
    // the offline fallback, and re-run if groups change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.groups, API_BASE]);

  // --- LOGIC SECTION ---
  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth <= 768);
    };
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  useEffect(() => {
    handleScrollTop();
  }, []);

  // Load user from localStorage / IndexedDB snapshot immediately for fast/offline initial render
  useEffect(() => {
    let isMounted = true;
    const loadInitialUser = async () => {
      try {
        const stored = localStorage.getItem("user");
        if (stored && isMounted) {
          setUserFromStorage(JSON.parse(stored));
        }
        const userId = Cookies.get("id");
        if (userId) {
          const cachedUser = await getDashboardSnapshot(userId);
          if (cachedUser && isMounted) {
            setUserFromStorage(cachedUser);
          }
        }
      } catch (e) {
        console.error("Failed to load cached user:", e);
      }
    };
    loadInitialUser();
    return () => {
      isMounted = false;
    };
  }, []);

  // Pick up a screenshot shared from Android's native share menu. The service
  // worker already stashed it in IndexedDB and let the navigation continue, so
  // this works whether the user landed here straight away or only after
  // logging in. Cleared as soon as it is consumed (or the popup is closed).
  useEffect(() => {
    let isMounted = true;
    getPendingSharedImage()
      .then((pending) => {
        if (isMounted && pending) {
          setSharedImageFile(pending.file);
          setShowQuickExpense(true);
        }
      })
      .catch(() => {
        // IndexedDB unavailable — nothing to recover; the manual flow still works.
      });
    return () => {
      isMounted = false;
    };
  }, []);

  const consumeSharedImage = () => {
    setSharedImageFile(null);
    clearPendingSharedImage();
  };

  // Persist fresh dashboard user data for offline fallback
  useEffect(() => {
    const userId = Cookies.get("id");
    if (userId && dashboardData?.user) {
      saveDashboardSnapshot(userId, dashboardData.user);
    }
  }, [dashboardData?.user]);

  // Warm personal and per-friend offline caches after dashboard data loads.
  useEffect(() => {
    const userId = Cookies.get("id");
    if (!userId || !dashboardData?.user || !navigator.onLine) return;

    let cancelled = false;
    Promise.allSettled([
      api.get(`${API_BASE}/expenses/personal?limit=20`),
      api.get(`${API_BASE}/expenses/friends/recent`),
    ])
      .then(async ([personalResult, friendsResult]) => {
        if (cancelled) return;

        if (personalResult.status === "fulfilled") {
          const personalData = personalResult.value.data;
          const personalTransactions = [...(personalData.expenses || [])].sort(
            (a, b) => new Date(a.date) - new Date(b.date)
          );
          const personalSaved = await savePersonalExpensesCache(userId, {
            transactions: personalTransactions,
            totalSpending: personalData.totalSpending || 0,
            totalCount: personalData.totalCount || 0,
            serverUserId: dashboardData.user._id,
          });
          if (!personalSaved) {
            console.error("Dashboard loaded personal expenses but did not cache them.");
          }
        } else {
          console.error("Failed to load personal expenses for offline cache:", personalResult.reason);
        }

        if (friendsResult.status === "fulfilled") {
          await Promise.all(
            (friendsResult.value.data.friends || []).map((friend) =>
              saveFriendExpensesCache(userId, friend.friendId, friend)
            )
          );
        } else {
          console.error("Failed to load friend transactions for offline cache:", friendsResult.reason);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [dashboardData?.user?._id, API_BASE]);

  // Sync FCM token without making an extra GET /user/:id request
  useEffect(() => {
    if (!user?._id || !navigator.onLine) return;

    async function syncFcmToken() {
      const userId = Cookies.get("id");
      if (!userId) return;

      localStorage.removeItem("tripMembers");
      localStorage.removeItem("currentGroup");

      try {
        const fcmTokens = user.fcmToken || [];
        const fcmToken = await requestNotificationPermission();
        if (fcmToken && !fcmTokens.includes(fcmToken)) {
          await api.post(`${API_BASE}/user/set-fcm-token`, {
            fcmToken,
            userId,
          });
        }
      } catch (err) {
        console.error("Error syncing FCM token:", err);
      }
    }

    syncFcmToken();
  }, [API_BASE, user?._id, user?.fcmToken]);

  useEffect(() => {
    const handleOnline = () => {
      refetch();
    };

    window.addEventListener("online", handleOnline);
    return () => window.removeEventListener("online", handleOnline);
  }, [refetch]);

  // --- UI SECTION (Redesigned) ---
  return (
    <div className="bg-zinc-950 text-zinc-100 p-4 pb-20 md:p-8 md:pb-8 relative selection:bg-indigo-500/30 font-sans">
      {/* Notification Banner */}
      <NotificationBanner />

      {/* 1. Controlled Background Theme (Max 2 colors) */}
      <div className="fixed inset-0 pointer-events-none z-0">
        {/* Simple top-down spotlight - Clean, no messy blobs */}
        <div className="absolute top-0 left-0 right-0 h-[500px] bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-900/20 via-zinc-950 to-zinc-950"></div>
        {/* Subtle noise texture for industry feel */}
        <div className="absolute inset-0 opacity-[0.03] bg-[url('https://grainy-gradients.vercel.app/noise.svg')]"></div>
      </div>

      <div className="relative z-10 max-w-7xl mx-auto">
        {/* Grid Layout: 7 cols for Main, 5 cols for Data/Friends */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* --- LEFT COLUMN (Primary Actions) --- */}
          <motion.div
            variants={stagger}
            initial="hidden"
            animate="show"
            className="md:col-span-1 lg:col-span-7 flex flex-col gap-6"
          >
            {/* Header Area */}
            <motion.div variants={headerDrop} className="pl-1">
              <TopNavbar user={user} />
            </motion.div>

            {/* Main Card Wrapper - Giving it a 'Premium Device' feel */}
            <motion.div variants={popIn} className="relative group perspective-1000">
              <FairFareCard user={user} />
            </motion.div>

            {/* Quick Actions Bar */}
            <motion.div variants={popIn}>
              <QuickActions
                onQuickExpenseClick={() => {
                  if (guardOfflineAction()) setShowQuickExpense(true);
                }}
              />
            </motion.div>

            {/* Trips Section - Wrapped in a clean container */}
            <motion.div
              variants={popIn}
              className="bg-zinc-900/50 border border-white/5 rounded-2xl p-1 backdrop-blur-sm overflow-hidden"
            >
              <div className="p-4 md:p-6">
                <TripsSection user={userWithBalances} />
              </div>
            </motion.div>
          </motion.div>

          {/* --- RIGHT COLUMN (Data & Social) --- */}
          <motion.div
            variants={stagger}
            initial="hidden"
            animate="show"
            className="md:col-span-1 lg:col-span-5 flex flex-col gap-6"
          >
            {/* Recent Expenses - The 'Ledger' (lazy loaded - below fold) */}
            <motion.div
              variants={popIn}
              className="flex-1 bg-zinc-900/50 border border-white/5 rounded-2xl backdrop-blur-sm overflow-hidden flex flex-col"
            >
              <div className="p-4 md:p-6 flex-1">
                <Suspense fallback={<div className="animate-pulse h-72 bg-zinc-800/50 rounded-xl"></div>}>
                  <RecentExpensesLazy user={userWithBalances} />
                </Suspense>
              </div>
            </motion.div>

            {/* Friends Section - The 'Contacts' (lazy loaded - below fold) */}
            {!isMobile && (
              <motion.div
                variants={popIn}
                className="bg-zinc-900/50 border border-white/5 rounded-2xl backdrop-blur-sm overflow-hidden"
              >
                <div className="p-4 md:p-6">
                  <Suspense fallback={<div className="animate-pulse h-72 bg-zinc-800/50 rounded-xl"></div>}>
                    <FriendsSectionLazy user={userWithBalances} />
                  </Suspense>
                </div>
              </motion.div>
            )}
          </motion.div>
        </div>
      </div>

      {/* Quick Add Expense Modal */}
      {showQuickExpense && (
        <UpiScreenshotExpensePopup
          isOpen={showQuickExpense}
          onClose={() => {
            setShowQuickExpense(false);
            consumeSharedImage();
          }}
          initialFile={sharedImageFile}
        />
      )}
    </div>
  );
};

export default Dashboard;
