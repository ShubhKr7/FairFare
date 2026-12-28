import { useState, useEffect, useRef, useCallback } from "react";
import { Helmet } from "react-helmet";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { ArrowLeft, Pencil, Check, X, ArrowUpRight, Image as ImageIcon, Camera, Loader2, CalendarDays, Trash2, Search, ChevronLeft, ChevronRight, Users} from "lucide-react";
import DatePicker from "./DatePicker";
import TripExpenseFilters from "./TripExpenseFilters";
import ExpenseCard from "./expenseCard";
import { motion, AnimatePresence } from "framer-motion";
import { FaChartBar } from "react-icons/fa";
import { useParams } from "react-router-dom";
import Cookies from "js-cookie";
import toast from "react-hot-toast";
import api from "../utils/api";
import { formatDateForPicker } from "../utils/dateUtils";
import { guardOfflineAction, isAppOffline } from "../utils/offlineGuard";
import {
  getTripSnapshot,
  updateTripSnapshot,
} from "../utils/dashboardCache";
const API_BASE = import.meta.env.VITE_API_BASE_URL;

const handleScrollTop = () => {
  window.scrollTo({
    top: 0,
    left: 0,
    behavior: "smooth",
  });
};

// Helper to generate a unique, vibrant mesh gradient based on string hash
const generateGradient = (str) => {
  if (!str) return "linear-gradient(135deg, #1e1b4b, #18181b)";
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }

  const colors = [
    `hsl(${Math.abs(hash % 360)}, 70%, 40%)`,
    `hsl(${Math.abs((hash * 1.5) % 360)}, 65%, 35%)`,
    `hsl(${Math.abs((hash * 2) % 360)}, 60%, 25%)`,
  ];

  return `linear-gradient(135deg, ${colors[0]}, ${colors[1]}, ${colors[2]})`;
};

const TripDetails = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const { tripId } = useParams(); // Now you get tripId directly from URL
  const [members, setMembers] = useState([]);
  const [tripDetails, setTripDetails] = useState(null); // Store trip details
  const [loading, setLoading] = useState(true); // Loading state for the GET request
  const [expenses, setExpenses] = useState([]);
  const [selectedMembers, setSelectedMembers] = useState([]);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [selectedMonth, setSelectedMonth] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const debounceTimer = useRef(null);
  const [showLeaveConfirmation, setShowLeaveConfirmation] = useState(false);
  const [showDeleteConfirmation, setShowDeleteConfirmation] = useState(false);
  const [showArchiveConfirmation, setShowArchiveConfirmation] = useState(false);
  const [showBannerDeleteConfirm, setShowBannerDeleteConfirm] = useState(false);
  const [isArchiving, setIsArchiving] = useState(false);
  const [showCrewPopup, setShowCrewPopup] = useState(false);
  const [cursor, setCursor] = useState(null);
  const [loadingExpenses, setLoadingExpenses] = useState(false);
  const loaderRef = useRef(null);
  const isFetchingRef = useRef(false);
  const expensesRequestRef = useRef(0);
  const cursorRef = useRef(null);
  const hasMoreRef = useRef(true);

  // Inline editing state
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editFrom, setEditFrom] = useState("");
  const [editTo, setEditTo] = useState("");
  const [saving, setSaving] = useState(false);
  const [isUploadingBanner, setIsUploadingBanner] = useState(false);
  const [bannerLightbox, setBannerLightbox] = useState(false);
  const fileInputRef = useRef(null);
  const filterRef = useRef(null);

  const formatDateDisplay = (d) => {
    if (!d) return null;
    const date = new Date(d);
    if (isNaN(date.getTime())) return null;
    return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  };

  // Helper to resolve member photo URL
  const getMemberPhotoUrl = (member) => {
    const currentUser = JSON.parse(localStorage.getItem("user") || "{}");
    const isCurrentUser = member._id === currentUser?._id;
    return isCurrentUser
      ? member?.profilePhotoUrl || currentUser?.profilePhotoUrl
      : member?.profilePhotoUrl || currentUser?.friends?.find((f) => (f.friend?._id || f.friend) === member._id)?.friend?.profilePhotoUrl;
  };

  // Helper to get member display name and initials
  const getMemberInfo = (member) => {
    const username = typeof member === "string" ? member : member?.username || "";
    return {
      name: username,
      initial: typeof member === "string" ? String(username).charAt(0) : member?.username?.charAt(0) || "?"
    };
  };

  const startEditing = () => {
    if (!guardOfflineAction()) return;
    setEditName(tripDetails?.name || "");
    setEditDescription(tripDetails?.description || "");
    setEditFrom(formatDateForPicker(tripDetails?.from));
    setEditTo(formatDateForPicker(tripDetails?.to));
    setIsEditing(true);
  };

  const cancelEditing = () => {
    setIsEditing(false);
  };

  const saveEditing = async () => {
    if (!guardOfflineAction()) return;
    if (!editName.trim()) {
      toast.error("Trip name cannot be empty.");
      return;
    }
    setSaving(true);
    try {
      const storedUser = localStorage.getItem("user");
      const user = JSON.parse(storedUser);
      const res = await api.put(`${API_BASE}/group/update/${tripId}`, {
        name: editName,
        description: editDescription,
        from: editFrom || null,
        to: editTo || null,
        userId: user._id,
      });
      if (res.status === 200) {
        setTripDetails((prev) => ({
          ...prev,
          name: editName.trim(),
          description: editDescription.trim(),
          from: editFrom || null,
          to: editTo || null,
        }));
        // Update localStorage too
        const cg = JSON.parse(localStorage.getItem("currentGroup") || "{}");
        cg.name = editName.trim();
        cg.description = editDescription.trim();
        localStorage.setItem("currentGroup", JSON.stringify(cg));
        toast.success("Trip updated!");
        setIsEditing(false);
      }
    } catch (err) {
      console.error("Error updating trip:", err);
      toast.error(err.response?.data?.message || "Failed to update trip.");
    } finally {
      setSaving(false);
    }
  };

  const handleBannerUpload = async (e) => {
    if (!guardOfflineAction(e)) return;
    const file = e.target.files[0];
    if (!file) return;

    // Basic validation
    if (!file.type.startsWith('image/')) {
      toast.error("Please upload an image file.");
      return;
    }

    const formData = new FormData();
    formData.append("banner", file);

    setIsUploadingBanner(true);
    try {
      const res = await api.put(`${API_BASE}/group/${tripId}/banner`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });

      if (res.status === 200) {
        setTripDetails(prev => ({
          ...prev,
          bannerUrl: res.data.group.bannerUrl,
          bannerId: res.data.group.bannerId
        }));
        toast.success("Banner updated successfully!");
      }
    } catch (err) {
      console.error("Banner upload error:", err);
      toast.error("Failed to upload banner.");
    } finally {
      setIsUploadingBanner(false);
    }
  };

  const handleBannerDelete = async () => {
    if (!guardOfflineAction()) return;
    if (!tripDetails?.bannerUrl) return;
    setIsUploadingBanner(true);
    try {
      const res = await api.delete(`${API_BASE}/group/${tripId}/banner`);
      if (res.status === 200) {
        setTripDetails(prev => ({ ...prev, bannerUrl: null, bannerId: null }));
        toast.success("Banner removed!");
      }
    } catch (err) {
      console.error("Banner delete error:", err);
      toast.error("Failed to remove banner.");
    } finally {
      setIsUploadingBanner(false);
    }
  };

  const fetchMeta = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await api.get(`${API_BASE}/group/get-group/${tripId}`);
      const groupData = res.data;
      setTripDetails(groupData);

      localStorage.setItem("currentGroup", JSON.stringify(groupData));

      const groupMembers = (groupData.members || []).map((m) => ({
        _id: m._id,
        username: m.username,
        profilePhotoUrl: m.profilePhotoUrl || null,
      }));

      localStorage.setItem("tripMembers", JSON.stringify(groupMembers));
      setMembers(groupMembers);
      // Fire-and-forget: keep the latest meta in the offline cache.
      void updateTripSnapshot(tripId, { group: groupData, members: groupMembers });
    } catch (e) {
      console.error(`[TripDetails] fetchMeta failed for ${tripId}:`, e);
      if (isAppOffline()) {
        console.log(`[TripDetails] App is offline, attempting to load from cache for ${tripId}`);
        const snapshot = await getTripSnapshot(tripId);
        if (snapshot) {
          console.log(`[TripDetails] Successfully loaded snapshot from cache for ${tripId}`);
          setTripDetails(snapshot.group);
          setMembers(snapshot.members || []);
        } else {
          console.warn(`[TripDetails] No offline snapshot found for ${tripId}`);
          toast.error("Trip not available offline");
        }
      } else {
        toast.error("Failed to load trip details");
      }
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    const hasTarget = window.location.hash || location.state?.highlightExpenseId;
    if (!hasTarget) {
      handleScrollTop();
    }
  }, []);

  // Scroll to and highlight expense if navigated with hash or state
  useEffect(() => {
    const targetId =
      location.state?.highlightExpenseId ||
      window.location.hash.replace("#", "");
    if (!targetId || expenses.length === 0) return;

    let attempts = 0;
    const interval = setInterval(() => {
      attempts++;
      const el =
        document.getElementById(`expense-card-${targetId}`) ||
        document.getElementById(`tx-card-${targetId}`) ||
        document.getElementById(targetId);

      if (el) {
        clearInterval(interval);
        requestAnimationFrame(() => {
          el.scrollIntoView({ behavior: "smooth", block: "center" });

          // Visual highlight effect
          el.style.transition = "all 0.4s ease";
          el.style.boxShadow =
            "0 0 0 2px #6366f1, 0 0 30px rgba(99, 102, 241, 0.45)";
          el.style.borderColor = "#818cf8";

          setTimeout(() => {
            el.style.boxShadow = "";
            el.style.borderColor = "";
          }, 3500);
        });
      } else if (attempts >= 15) {
        clearInterval(interval);
      }
    }, 150);

    return () => clearInterval(interval);
  }, [expenses, location.hash, location.state]);

  //Fetching group Meta Data
  useEffect(() => {
    fetchMeta();
  }, [tripId]);

  // Debounce search query changes by 300ms
  useEffect(() => {
    if (debounceTimer.current) clearTimeout(debounceTimer.current);
    debounceTimer.current = setTimeout(() => {
      setDebouncedSearch(searchQuery.trim());
    }, 300);

    return () => {
      if (debounceTimer.current) clearTimeout(debounceTimer.current);
    };
  }, [searchQuery]);

  // Fetching Group Expenses (debounced / locked to prevent duplicate race conditions)
  const loadExpenses = useCallback(
    async (reset = false) => {
      if (isFetchingRef.current && !reset) return;
      if (!reset && !hasMoreRef.current) return;

      const requestId = ++expensesRequestRef.current;
      isFetchingRef.current = true;
      setLoadingExpenses(true);

      try {
        const currentCursor = reset ? null : cursorRef.current;
        const params = { limit: 20 };
        if (currentCursor) {
          params.cursor = currentCursor;
        }

        if (debouncedSearch) {
          params.search = debouncedSearch;
        }

        if (selectedMembers.length > 0) {
          params.participants = selectedMembers.join(",");
        }

        const monthRange = selectedMonth
          ? {
            startDate: `${selectedMonth}-01`,
            endDate: formatDateForPicker(new Date(
              Number(selectedMonth.slice(0, 4)),
              Number(selectedMonth.slice(5, 7)),
              0
            )),
          }
          : null;
        if (monthRange?.startDate || startDate) {
          params.startDate = monthRange?.startDate || startDate;
        }
        if (monthRange?.endDate || endDate) {
          params.endDate = monthRange?.endDate || endDate;
        }
        if (monthRange || startDate || endDate) {
          params.timezoneOffset = new Date().getTimezoneOffset();
        }

        const res = await api.get(`${API_BASE}/group/${tripId}/expenses`, {
          params,
        });

        if (requestId !== expensesRequestRef.current) return;

        const newExpenses = res.data.expenses || [];
        const nextCursor = res.data.nextCursor;
        const hasNext = Boolean(nextCursor);

        cursorRef.current = nextCursor;
        hasMoreRef.current = hasNext;

        setExpenses((prev) => {
          if (reset) {
            return newExpenses;
          }
          // De-duplicate by _id to guarantee no duplicate cards
          const existingIds = new Set(prev.map((e) => e._id));
          const filteredNew = newExpenses.filter((e) => !existingIds.has(e._id));
          return [...prev, ...filteredNew];
        });

        // Cache unfiltered pages for offline use (never filtered results).
        const hasFilters =
          Boolean(debouncedSearch) ||
          selectedMembers.length > 0 ||
          Boolean(startDate) ||
          Boolean(endDate) ||
          Boolean(selectedMonth);
        if (!hasFilters && newExpenses.length > 0) {
          void updateTripSnapshot(tripId, { expenses: newExpenses });
        }
      } catch (err) {
        if (requestId === expensesRequestRef.current) {
          const hasFilters =
            Boolean(debouncedSearch) ||
            selectedMembers.length > 0 ||
            Boolean(startDate) ||
            Boolean(endDate) ||
            Boolean(selectedMonth);
          if (isAppOffline() && !hasFilters) {
            // Fall back to the last cached unfiltered expenses.
            getTripSnapshot(tripId).then((snapshot) => {
              if (snapshot?.expenses?.length) {
                setExpenses(snapshot.expenses);
                hasMoreRef.current = false;
              }
            });
          } else {
            toast.error("Failed to load expenses");
          }
        }
      } finally {
        if (requestId === expensesRequestRef.current) {
          isFetchingRef.current = false;
          setLoadingExpenses(false);
        }
      }
    },
    [tripId, selectedMembers, debouncedSearch, startDate, endDate, selectedMonth]
  );

  // Initial fetch / reset on tripId, selectedMembers, or debouncedSearch change
  useEffect(() => {
    cursorRef.current = null;
    hasMoreRef.current = true;
    loadExpenses(true);
  }, [loadExpenses]);

  // Infinite scroll trigger via IntersectionObserver
  useEffect(() => {
    const el = loaderRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (
          entries[0].isIntersecting &&
          hasMoreRef.current &&
          !isFetchingRef.current
        ) {
          loadExpenses(false);
        }
      },
      { threshold: 0.1 }
    );

    observer.observe(el);

    return () => {
      observer.disconnect();
    };
  }, [loadExpenses]);

  // Handle adding new members (avoid adding existing ones)
  const handleAddMember = () => {
    if (!guardOfflineAction()) return;
    navigate(`/add-members/${tripId}`);
  };

  const handleRemoveMember = () => {
    if (!guardOfflineAction()) return;
    if (members.length <= 1) {
      toast.error("You must have at least one more member in the group.");
      return;
    }
    navigate(`/remove-members/${tripId}`);
  };

  const handleAddExpenseClick = () => {
    if (!guardOfflineAction()) return;
    if (members.length <= 1) {
      toast.error(
        "Please add at least one more member to the group before adding an expense."
      );
      return;
    }
    navigate("/add-expense", { state: { members, propGroupId: tripId } });
  };

  const handleBackClick = () => {
    // Remove trip members and current group from localStorage
    localStorage.removeItem("tripMembers");
    localStorage.removeItem("currentGroup");

    // Navigate back to the dashboard
    navigate(`/dash`);
  };

  const HandleLeaveGroup = async () => {
    if (!guardOfflineAction()) return;
    if (members.length <= 1) {
      toast.error("You cannot leave the group as you are the only member.");
      return;
    }
    try {
      const storedUser = localStorage.getItem("user");
      const user = JSON.parse(storedUser);
      const currentUserId = user._id;
      const res = await api.post(
        `${API_BASE}/group/remove-members/${tripId}`,
        // `//http://localhost:8000/group/remove-members/${tripId}`,
        {
          members: [currentUserId], // Send only the current user ID to remove
        }
      );

      if (res.status !== 200) {
        toast.error("Failed to leave group. Try again.");
        return;
      }

      toast.success("You left the group successfully!");

      // Clear local storage
      localStorage.removeItem("tripMembers");
      localStorage.removeItem("currentGroup");

      // Redirect to dashboard
      navigate("/dash");
    } catch (error) {
      console.error("Leave Group Error:", error);
      toast.error("An error occurred while leaving the group.");
    }
  };

  const HandleDeleteGroup = async () => {
    if (!guardOfflineAction()) return;
    try {
      const storedUser = localStorage.getItem("user");
      if (!storedUser) {
        toast.error("User not logged in. Please log in again.");
        navigate("/login");
        return;
      }
      const user = JSON.parse(storedUser);
      const currentUserId = user._id;
      const res = await api.delete(`${API_BASE}/group/${tripId}`, {
        data: { userId: currentUserId }
      });

      if (res.status !== 200) {
        toast.error("Failed to delete group. Try again.");
        return;
      }

      toast.success("Group deleted successfully!");

      // Clear local storage
      localStorage.removeItem("tripMembers");
      localStorage.removeItem("currentGroup");

      // Redirect to dashboard
      navigate("/dash");
    } catch (error) {
      console.error("Delete Group Error:", error);
      toast.error("An error occurred while deleting the group.");
    }
  };
  // true if the current user is in this group's hiddenBy list
  const isArchived = (() => {
    const userId = Cookies.get("id");
    return (tripDetails?.hiddenBy || []).some(
      (id) => id === userId || id?.toString?.() === userId
    );
  })();

  const handleToggleArchive = async () => {
    if (!guardOfflineAction()) return;
    setIsArchiving(true);
    try {
      const userId = Cookies.get("id");
      if (isArchived) {
        await api.put(`${API_BASE}/group/unarchive/${tripId}`, { userId });
        // Refresh group data so isArchived recalculates
        const res = await api.get(`${API_BASE}/group/get-group/${tripId}`);
        setTripDetails(res.data);
        toast.success("Group unarchived! It's back in your trips list.");
      } else {
        await api.put(`${API_BASE}/group/archive/${tripId}`, { userId });
        toast.success("Group archived. Find it anytime in Archived Trips.");
        localStorage.removeItem("tripMembers");
        localStorage.removeItem("currentGroup");
        navigate("/dash");
      }
    } catch (err) {
      console.error("Archive toggle error:", err);
      toast.error(isArchived ? "Failed to unarchive group." : "Failed to archive group.");
    } finally {
      setIsArchiving(false);
      setShowArchiveConfirmation(false);
    }
  };

  const handleDeleteExpense = (deletedExpenseId) => {
    if (!guardOfflineAction()) return;
    // 2a) Filter it out of local `expenses`
    setExpenses((prev) => prev.filter((exp) => exp._id !== deletedExpenseId));

    // 2c) Re-fetch meta silently to update totals/balances
    fetchMeta(true);
  };

  const handleApplyFilters = ({ searchQuery: nextSearchQuery, selectedMembers: nextMembers, startDate: nextStartDate, endDate: nextEndDate, selectedMonth: nextMonth }) => {
    setSearchQuery(nextSearchQuery);
    setSelectedMembers(nextMembers);
    setStartDate(nextStartDate);
    setEndDate(nextEndDate);
    setSelectedMonth(nextMonth);
  };

  const handleClearAllFilters = () => {
    setSearchQuery("");
    setSelectedMembers([]);
    setStartDate("");
    setEndDate("");
    setSelectedMonth("");
  };

  const trimmedSearch = searchQuery.trim().toLowerCase();
  const hasActiveFilters = Boolean(
    trimmedSearch || startDate || endDate || selectedMonth || selectedMembers.length > 0
  );
  const filteredExpenses = expenses
    .filter((expense) => {
      if (!trimmedSearch) return true;
      const title = String(expense.title || "").toLowerCase();
      const category = String(expense.category || "").toLowerCase();
      const subcategory = String(expense.subcategory || "").toLowerCase();
      return (
        title.includes(trimmedSearch) ||
        category.includes(trimmedSearch) ||
        subcategory.includes(trimmedSearch)
      );
    })
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  return (
    <Helmet>
      <title>{tripDetails?.name || 'FairFare | Trip Details'}</title>
      <meta name="description" content={tripDetails?.description || 'View trip expenses and details'} />
      <link rel="canonical" href="https://fairfare-beta.vercel.app/tripDetails/:tripId" />
    </Helmet>
    <div className="min-h-screen bg-zinc-950 text-zinc-100 relative font-sans selection:bg-indigo-500/30">
      <Helmet>
        <title>{tripDetails?.name || 'FairFare | Trip Details'}</title>
        <meta name="description" content={tripDetails?.description || 'View trip expenses and details'} />
        <link rel="canonical" href={`https://fairfare-beta.vercel.app/tripDetails/${tripId}`} />
      </Helmet>
      {/* --- BACKGROUND ATMOSPHERE --- */}
      <div className="fixed inset-0 pointer-events-none z-0">
        <div className="absolute top-[-10%] left-[-10%] w-[60%] h-[60%] bg-indigo-900/20 rounded-full blur-[120px] animate-pulse-slow"></div>
        <div className="absolute top-[20%] right-[-10%] w-[50%] h-[50%] bg-fuchsia-900/10 rounded-full blur-[120px]"></div>
        <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-[0.04]"></div>
      </div>

      <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 py-8">
        {/* --- NAVIGATION BAR --- */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: "easeOut" }}
          className="flex justify-between items-center mb-8"
        >
          <button
            onClick={handleBackClick}
            className="group flex items-center gap-2 px-4 py-2 rounded-full bg-zinc-900/50 border border-white/10 hover:bg-white/10 hover:border-white/20 transition-all backdrop-blur-md"
          >
            <ArrowLeft className="w-4 h-4 text-zinc-400 group-hover:text-white transition-colors" />
            <span className="text-sm font-medium text-zinc-400 group-hover:text-white transition-colors">
              Back
            </span>
          </button>

          <div className="flex items-center gap-2">
            <button
              onClick={(e) => {
                if (!guardOfflineAction(e)) return;
                setShowArchiveConfirmation(true);
              }}
              className={`text-xs font-medium px-3 py-1.5 rounded-lg transition-colors uppercase tracking-wider border border-transparent ${isArchived
                ? "text-emerald-500 hover:text-emerald-400 hover:bg-emerald-500/10 hover:border-emerald-500/20"
                : "text-amber-500 hover:text-amber-400 hover:bg-amber-500/10 hover:border-amber-500/20"
                }`}
            >
              {isArchived ? "Unarchive" : "Archive"}
            </button>
            {/* Show Delete Group instead of Leave Group when only 1 member and no expenses */}
            {members.length <= 1 && expenses.length === 0 ? (
              <button
                onClick={(e) => {
                  if (!guardOfflineAction(e)) return;
                  setShowDeleteConfirmation(true);
                }}
                className="text-xs font-bold text-indigo-400 hover:text-indigo-300 px-3 py-1.5 rounded-lg hover:bg-indigo-500/10 transition-colors uppercase tracking-wider border border-transparent hover:border-indigo-500/20"
              >
                Delete Group
              </button>
            ) : (
              <button
                onClick={(e) => {
                  if (!guardOfflineAction(e)) return;
                  setShowLeaveConfirmation(true);
                }}
                className="text-xs font-bold text-red-500 hover:text-red-400 px-3 py-1.5 rounded-lg hover:bg-red-500/10 transition-colors uppercase tracking-wider border border-transparent hover:border-red-500/20"
              >
                Leave Group
              </button>
            )}
          </div>
        </motion.div>

        {/* --- HERO SECTION: Compact Mission Brief --- */}
        <motion.div
          initial={{ opacity: 0, y: 30, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.6, ease: "easeOut", delay: 0.15 }}
          className="relative bg-zinc-900/60 backdrop-blur-xl border border-white/10 rounded-2xl overflow-hidden shadow-xl mb-6 group/banner-container"
        >

          {/* Banner Image Area */}
          <div className="relative h-40 sm:h-56 w-full overflow-hidden bg-zinc-800">
            {tripDetails?.bannerUrl ? (
              <img
                src={tripDetails.bannerUrl}
                alt="Trip Banner"
                onClick={() => setBannerLightbox(true)}
                className="w-full h-full object-cover transition-transform duration-700 group-hover/banner-container:scale-105 cursor-zoom-in"
              />
            ) : (
              <div
                className="w-full h-full flex items-center justify-center opacity-80"
                style={{ background: generateGradient(tripDetails?.name) }}
              >
                <div className="absolute inset-0 bg-black/20 backdrop-blur-[2px]"></div>
                <ImageIcon className="w-12 h-12 text-white/20 relative z-10" />
              </div>
            )}

            {/* Gradient Overlay */}
            <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-zinc-950/20 to-transparent pointer-events-none"></div>

            {/* Banner Actions */}
            <div className="absolute top-4 right-4 flex items-center gap-2">
              <input
                type="file"
                ref={fileInputRef}
                className="hidden"
                accept="image/*"
                onChange={handleBannerUpload}
              />
              <button
                onClick={(e) => {
                  if (!guardOfflineAction(e)) return;
                  fileInputRef.current?.click();
                }}
                disabled={isUploadingBanner}
                className="flex items-center gap-2 px-3 py-1.5 bg-black/40 hover:bg-black/60 backdrop-blur-md border border-white/10 rounded-lg text-[10px] font-bold uppercase tracking-wider text-white transition-all active:scale-95"
              >
                {isUploadingBanner ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Camera className="w-3.5 h-3.5" />
                )}
                {tripDetails?.bannerUrl ? "Change Cover" : "Add Cover"}
              </button>
              {tripDetails?.bannerUrl && (
                <button
                  onClick={(e) => {
                    if (!guardOfflineAction(e)) return;
                    setShowBannerDeleteConfirm(true);
                  }}
                  disabled={isUploadingBanner}
                  className="flex items-center gap-2 px-3 py-1.5 bg-red-900/40 hover:bg-red-900/60 backdrop-blur-md border border-red-500/20 rounded-lg text-[10px] font-bold uppercase tracking-wider text-red-300 hover:text-red-200 transition-all active:scale-95 disabled:opacity-50"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Remove
                </button>
              )}
            </div>
          </div>

          <div className="px-5 py-5 sm:px-6 sm:py-6 relative">
            {/* Subtle Top Glow */}
            <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-indigo-500/0 via-indigo-500/50 to-indigo-500/0"></div>

            {loading ? (
              <div className="animate-pulse flex justify-between items-center">
                <div className="space-y-2 w-1/2">
                  <div className="h-8 w-3/4 bg-zinc-800 rounded-lg"></div>
                  <div className="h-3 w-1/2 bg-zinc-800 rounded-lg"></div>
                </div>
                <div className="h-10 w-24 bg-zinc-800 rounded-lg"></div>
              </div>
            ) : (
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                {/* Trip Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3 mb-1">
                    <span className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest border border-indigo-500/20 px-1.5 rounded">
                      Trip #
                      {tripDetails?._id?.slice(-4).toUpperCase() || "0000"}
                    </span>
                  </div>

                  {isEditing ? (
                    <div className="space-y-3 mt-2">
                      <input
                        type="text"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className="w-full bg-zinc-800 border border-white/10 rounded-lg px-3 py-2 text-xl font-bold text-white focus:outline-none focus:border-indigo-500/50 transition-colors"
                        placeholder="Trip name"
                        autoFocus
                      />
                      <input
                        type="text"
                        value={editDescription}
                        onChange={(e) => setEditDescription(e.target.value)}
                        className="w-full bg-zinc-800 border border-white/10 rounded-lg px-3 py-2 text-sm text-zinc-300 focus:outline-none focus:border-indigo-500/50 transition-colors"
                        placeholder="Description (optional)"
                      />
                      <div className="grid grid-cols-2 gap-3">
                        <div className="relative">
                          <DatePicker
                            label="From"
                            placeholder="Start date"
                            value={editFrom}
                            onChange={(val) => setEditFrom(val)}
                            labelClassName="text-xs font-medium text-zinc-500 mb-1 block uppercase tracking-wider"
                            buttonClassName="bg-zinc-800 border border-white/10"
                          />
                        </div>
                        <div className="relative">
                          <DatePicker
                            label="To"
                            placeholder="End date"
                            value={editTo}
                            min={editFrom}
                            onChange={(val) => setEditTo(val)}
                            labelClassName="text-xs font-medium text-zinc-500 mb-1 block uppercase tracking-wider"
                            buttonClassName="bg-zinc-800 border border-white/10"
                          />
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={saveEditing}
                          disabled={saving}
                          className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold transition-colors disabled:opacity-50"
                        >
                          <Check className="w-3.5 h-3.5" />
                          {saving ? "Saving..." : "Save"}
                        </button>
                        <button
                          onClick={cancelEditing}
                          className="flex items-center gap-1.5 px-3 py-1.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded-lg text-xs font-bold transition-colors border border-white/10"
                        >
                          <X className="w-3.5 h-3.5" />
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-center gap-2 group/title">
                        <h1 className="text-2xl sm:text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white via-zinc-200 to-zinc-500 tracking-tight truncate">
                          {tripDetails?.name}
                        </h1>
                        <button
                          onClick={startEditing}
                          className="p-1 rounded-md hover:bg-white/10 text-zinc-500 hover:text-indigo-400 transition-all"
                          title="Edit trip details"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                      </div>
                      <p className="text-zinc-500 text-sm mt-1 line-clamp-1 max-w-xl font-medium">
                        {tripDetails?.description || "No description provided."}
                      </p>
                      <div className="flex items-center gap-2 mt-2 text-xs text-zinc-500">
                        <CalendarDays className="w-3.5 h-3.5 text-indigo-400/60" />
                        {tripDetails?.from || tripDetails?.to ? (
                          <>
                            <span className="font-medium">
                              {formatDateDisplay(tripDetails.from) || "No start date"}
                            </span>
                            <span className="text-zinc-700">→</span>
                            <span className="font-medium">
                              {formatDateDisplay(tripDetails.to) || "No end date"}
                            </span>
                          </>
                        ) : (
                          <span className="italic text-zinc-600">No dates set</span>
                        )}
                      </div>
                    </>
                  )}
                </div>

                {/* Compact Actions */}
                <div className="shrink-0 flex items-center gap-3 w-full md:w-auto mt-2 md:mt-0">
                  <button
                    onClick={(e) => {
                      if (!guardOfflineAction(e)) return;
                      navigate("/analytics", { state: { group: tripDetails } });
                    }}
                    className="flex-1 md:flex-none flex items-center justify-center gap-2 px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-white rounded-lg border border-white/5 hover:border-indigo-500/30 transition-all group"
                  >
                    <FaChartBar className="text-indigo-400 group-hover:text-indigo-300 text-xs" />
                    <span className="text-xs font-bold uppercase tracking-wide">
                      Analytics
                    </span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* --- LEFT COLUMN: The Crew (Members) --- */}
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, ease: "easeOut", delay: 0.3 }}
            className="lg:col-span-4 flex items-start gap-2"
          >
            {/* The Crew Button */}
            <button
              onClick={() => setShowCrewPopup(true)}
              className="group flex items-center justify-center gap-3 w-12 h-12 sm:w-auto sm:h-auto sm:px-6 sm:py-3.5 rounded-full sm:rounded-2xl bg-zinc-900/40 border border-white/5 hover:bg-white/10 hover:border-indigo-500/30 transition-all backdrop-blur-md shadow-xl hover:shadow-indigo-500/10 active:scale-95"
              title="View Crew Members"
            >
              <Users className="w-5 h-5 text-indigo-400 group-hover:text-indigo-300 transition-colors" />
              <span className="hidden sm:block text-sm font-bold text-zinc-300 group-hover:text-white uppercase tracking-wider">
                The Crew
              </span>
              <span className="hidden sm:flex items-center justify-center text-[10px] bg-zinc-800 text-zinc-400 px-2 py-0.5 rounded-full border border-white/5 ml-1">
                {members.length}
              </span>
            </button>

            {/* Filter Button */}
            <button
              onClick={() => filterRef.current?.open()}
              className="group flex items-center justify-center gap-3 w-12 h-12 sm:w-auto sm:h-auto sm:px-6 sm:py-3.5 rounded-full sm:rounded-2xl bg-zinc-900/40 border border-white/5 hover:bg-white/10 hover:border-indigo-500/30 transition-all backdrop-blur-md shadow-xl hover:shadow-indigo-500/10 active:scale-95"
              title="Filter Expenses"
            >
              <Search className="w-5 h-5 text-indigo-400 group-hover:text-indigo-300 transition-colors" />
              <span className="hidden sm:block text-sm font-bold text-zinc-300 group-hover:text-white uppercase tracking-wider">
                Filter
              </span>
            </button>
          </motion.div>

          {/* --- RIGHT COLUMN: The Log (Expenses) --- */}
          <motion.div
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, ease: "easeOut", delay: 0.45 }}
            className="lg:col-span-8"
          >
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                Mission Log
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
              </h2>
              <button
                onClick={handleAddExpenseClick}
                className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-sm font-bold shadow-lg shadow-indigo-900/20 hover:-translate-y-0.5 transition-all active:scale-95"
              >
                <span>+</span> Add Expense
              </button>
            </div>

            <TripExpenseFilters
              ref={filterRef}
              members={members}
              selectedMembers={selectedMembers}
              startDate={startDate}
              endDate={endDate}
              selectedMonth={selectedMonth}
              searchQuery={searchQuery}
              tripFrom={tripDetails?.from}
              tripTo={tripDetails?.to}
              onApply={handleApplyFilters}
              onClearAll={handleClearAllFilters}
            />

            {loadingExpenses && (
              <div className="flex justify-center py-12">
                <div className="w-6 h-6 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
              </div>
            )}

            <div className="space-y-4 min-h-[300px]">
              {expenses.length === 0 && !hasActiveFilters ? (
                <div className="h-64 flex flex-col items-center justify-center border-2 border-dashed border-zinc-800 rounded-3xl bg-zinc-900/20 text-center p-8">
                  <div className="w-16 h-16 bg-zinc-800/50 rounded-full flex items-center justify-center mb-4 text-zinc-600">
                    <svg
                      className="w-8 h-8"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={1.5}
                        d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01"
                      />
                    </svg>
                  </div>
                  <h3 className="text-lg font-bold text-zinc-300">Log Empty</h3>
                  <p className="text-sm text-zinc-500 mt-2 max-w-xs mx-auto">
                    Start recording your expenses to populate the mission log.
                  </p>
                </div>
              ) : filteredExpenses.length === 0 ? (
                <div className="h-56 flex flex-col items-center justify-center border-2 border-dashed border-zinc-800/80 rounded-2xl bg-zinc-900/20 text-center p-6">
                  <Search className="w-8 h-8 text-zinc-600 mb-2" />
                  <h3 className="text-base font-semibold text-zinc-300">No matching expenses</h3>
                  <p className="text-xs text-zinc-500 mt-1 max-w-xs">
                    {startDate || endDate || selectedMonth || selectedMembers.length > 0
                      ? "No expenses match the selected filters."
                      : `No expenses match "${searchQuery.trim()}". Try a different keyword.`}
                  </p>
                  <button
                    onClick={() => {
                      setSearchQuery("");
                      setStartDate("");
                      setEndDate("");
                      setSelectedMonth("");
                      setSelectedMembers([]);
                    }}
                    className="mt-3 px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs font-medium text-zinc-300 border border-white/5 transition-colors"
                  >
                    Clear Filters
                  </button>
                </div>
              ) : (
                filteredExpenses.map((expense, idx) => (
                  <ExpenseCard
                    key={expense._id || idx}
                    id={`expense-card-${expense._id}`}
                    _id={expense._id}
                    title={expense.title}
                    category={expense.category}
                    subcategory={expense.subcategory}
                    time={expense.date || expense.createdAt}
                    description={""}
                    amount={expense.amount}
                    iconColor={"bg-indigo-500"} // Maintaining the theme
                    paidBy={expense.paidBy}
                    beneficiaries={expense.owedBy}
                    onDelete={handleDeleteExpense}
                    isPersonal={false}
                    imageUrl={expense.imageUrl}
                    isTrip={true}
                  />
                ))
              )}
              <div ref={loaderRef} className="h-1 w-full"></div>
            </div>
          </motion.div>
        </div>

        {/* --- LEAVE CONFIRMATION MODAL --- */}
        {showLeaveConfirmation && (
          <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in">
            <div className="bg-zinc-900 border border-red-500/30 p-6 rounded-2xl max-w-sm w-full shadow-2xl shadow-red-900/10">
              <h3 className="text-xl font-bold text-white mb-2">
                Abort Mission?
              </h3>
              <p className="text-zinc-400 text-sm mb-6 leading-relaxed">
                Leaving this group will remove your access to all shared
                expenses and analytics. This action cannot be undone.
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() => setShowLeaveConfirmation(false)}
                  className="flex-1 py-2.5 rounded-lg border border-zinc-700 text-zinc-300 font-medium hover:bg-zinc-800 transition-colors"
                >
                  Stay
                </button>
                <button
                  onClick={() => {
                    setShowLeaveConfirmation(false);
                    HandleLeaveGroup();
                  }}
                  className="flex-1 py-2.5 rounded-lg bg-red-600 text-white font-bold hover:bg-red-500 shadow-lg shadow-red-900/20 transition-all"
                >
                  Leave Group
                </button>
              </div>
            </div>
          </div>
        )}

        {/* --- ARCHIVE / UNARCHIVE CONFIRMATION MODAL --- */}
        {showArchiveConfirmation && (
          <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in">
            <div className={`bg-zinc-900 p-6 rounded-2xl max-w-sm w-full shadow-2xl border ${isArchived ? "border-emerald-500/30 shadow-emerald-900/10" : "border-amber-500/30 shadow-amber-900/10"
              }`}>
              {/* Icon */}
              <div className={`w-12 h-12 rounded-full flex items-center justify-center mb-4 border ${isArchived ? "bg-emerald-500/10 border-emerald-500/20" : "bg-amber-500/10 border-amber-500/20"
                }`}>
                <svg className={`w-6 h-6 ${isArchived ? "text-emerald-400" : "text-amber-400"}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  {isArchived ? (
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                  ) : (
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                  )}
                </svg>
              </div>
              <h3 className="text-xl font-bold text-white mb-1">
                {isArchived ? "Unarchive this group?" : "Archive this group?"}
              </h3>
              <p className="text-zinc-400 text-sm mb-3 leading-relaxed">
                {isArchived
                  ? "This group will be restored to your active trips list. Everything is still intact."
                  : <>This group will be hidden from your dashboard and trips list. <span className="text-zinc-200 font-medium">Everything stays intact</span> — members, expenses, and balances are untouched.</>}
              </p>
              {!isArchived && (
                <p className="text-zinc-600 text-xs mb-6 leading-relaxed border-t border-white/5 pt-3">
                  You can unarchive it anytime from the Archived Trips section.
                </p>
              )}
              <div className={`flex gap-3 ${isArchived ? "mt-6" : ""}`}>
                <button
                  onClick={() => setShowArchiveConfirmation(false)}
                  disabled={isArchiving}
                  className="flex-1 py-2.5 rounded-lg border border-zinc-700 text-zinc-300 font-medium hover:bg-zinc-800 transition-colors disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  onClick={handleToggleArchive}
                  disabled={isArchiving}
                  className={`flex-1 py-2.5 rounded-lg text-white font-bold shadow-lg transition-all disabled:opacity-50 ${isArchived
                    ? "bg-emerald-600 hover:bg-emerald-500 shadow-emerald-900/20"
                    : "bg-amber-600 hover:bg-amber-500 shadow-amber-900/20"
                    }`}
                >
                  {isArchiving ? "Please wait..." : isArchived ? "Unarchive" : "Archive"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* --- DELETE GROUP CONFIRMATION MODAL --- */}
        {showDeleteConfirmation && (
          <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in">
            <div className="bg-zinc-900 border border-red-500/30 p-6 rounded-2xl max-w-sm w-full shadow-2xl shadow-red-900/10">
              <div className="w-12 h-12 rounded-full flex items-center justify-center mb-4 bg-red-500/10 border border-red-500/20">
                <Trash2 className="w-6 h-6 text-red-400" />
              </div>
              <h3 className="text-xl font-bold text-white mb-2">
                Delete Group?
              </h3>
              <p className="text-zinc-400 text-sm mb-3 leading-relaxed">
                This will permanently delete the group and all its expenses. This action cannot be undone.
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() => setShowDeleteConfirmation(false)}
                  className="flex-1 py-2.5 rounded-lg border border-zinc-700 text-zinc-300 font-medium hover:bg-zinc-800 transition-colors disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    setShowDeleteConfirmation(false);
                    HandleDeleteGroup();
                  }}
                  className="flex-1 py-2.5 rounded-lg bg-red-600 text-white font-bold hover:bg-red-500 shadow-lg shadow-red-900/20 transition-all disabled:opacity-50"
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        )}

        {/* --- DELETE BANNER CONFIRMATION MODAL --- */}
        {showBannerDeleteConfirm && (
          <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in">
            <div className="bg-zinc-900 border border-red-500/30 p-6 rounded-2xl max-w-sm w-full shadow-2xl shadow-red-900/10">
              <div className="w-12 h-12 rounded-full flex items-center justify-center mb-4 bg-red-500/10 border border-red-500/20">
                <Trash2 className="w-6 h-6 text-red-400" />
              </div>
              <h3 className="text-xl font-bold text-white mb-2">
                Remove cover image?
              </h3>
              <p className="text-zinc-400 text-sm mb-6 leading-relaxed">
                The cover image will be permanently deleted. This action cannot be undone.
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() => setShowBannerDeleteConfirm(false)}
                  disabled={isUploadingBanner}
                  className="flex-1 py-2.5 rounded-lg border border-zinc-700 text-zinc-300 font-medium hover:bg-zinc-800 transition-colors disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    setShowBannerDeleteConfirm(false);
                    handleBannerDelete();
                  }}
                  disabled={isUploadingBanner}
                  className="flex-1 py-2.5 rounded-lg bg-red-600 text-white font-bold hover:bg-red-500 shadow-lg shadow-red-900/20 transition-all disabled:opacity-50"
                >
                  {isUploadingBanner ? "Deleting..." : "Delete"}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* --- BANNER LIGHTBOX --- */}
      {bannerLightbox && tripDetails?.bannerUrl && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 backdrop-blur-sm animate-in fade-in duration-200"
          onClick={() => setBannerLightbox(false)}
        >
          {/* Close button */}
          <button
            onClick={() => setBannerLightbox(false)}
            className="absolute top-4 right-4 p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors z-10"
          >
            <X className="w-6 h-6" />
          </button>
          {/* Image — stop propagation so clicking image itself doesn't close */}
          <img
            src={tripDetails.bannerUrl}
            alt="Trip Banner"
            onClick={(e) => e.stopPropagation()}
            className="max-w-[95vw] max-h-[90vh] object-contain rounded-xl shadow-2xl"
          />
        </div>
      )}

      {/* --- THE CREW POPUP --- */}
      <AnimatePresence>
        {showCrewPopup && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center z-[100] p-4"
            onClick={() => setShowCrewPopup(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
              className="bg-zinc-900 border border-white/10 rounded-3xl max-w-md w-full shadow-2xl relative overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
            {/* Close Button */}
            <button
              onClick={() => setShowCrewPopup(false)}
              className="absolute top-4 right-4 p-2 rounded-full hover:bg-white/10 text-zinc-500 hover:text-white transition-all z-10"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="p-6 sm:p-8">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-bold text-white flex items-center gap-2">
                  The Crew
                  <span className="text-xs bg-zinc-800 text-zinc-400 px-2.5 py-1 rounded-full border border-white/5">
                    {members.length}
                  </span>
                </h2>
              </div>

              {/* Members List */}
              <div className="space-y-3 max-h-[400px] overflow-y-auto custom-scrollbar pr-2">
                {members.length > 0 ? (
                  members.map((member, index) => {
                    const storedUser = localStorage.getItem("user");
                    const currentUser = storedUser ? JSON.parse(storedUser) : null;
                    const isCurrentUser = currentUser && member._id === currentUser._id;
                    const photoUrl = isCurrentUser
                      ? currentUser?.profilePhotoUrl || member?.profilePhotoUrl
                      : member?.profilePhotoUrl || currentUser?.friends?.find((f) => (f.friend?._id || f.friend) === member._id)?.friend?.profilePhotoUrl;
                    const memberName = typeof member === "string" ? member : member?.username || "";
                    const memberInitial = typeof member === "string" ? member.charAt(0) : member?.username?.charAt(0) || "?";

                    return (
                      <div key={index}>
                        <Link
                          to={isCurrentUser ? `/personal-expenses` : `/transaction-history/${member._id}`}
                          onClick={(e) => {
                            if (!isCurrentUser && !guardOfflineAction(e)) return;
                            setShowCrewPopup(false);
                          }}
                        >
                          <div className="flex items-center gap-3 p-2 rounded-xl hover:bg-white/5 transition-colors group cursor-pointer">
                            {photoUrl ? (
                              <img
                                src={photoUrl}
                                alt={memberName}
                                className="w-10 h-10 rounded-full object-cover border border-white/10 shadow-inner group-hover:border-indigo-500/50 transition-colors shrink-0"
                                onError={(e) => {
                                  e.currentTarget.style.display = "none";
                                  if (e.currentTarget.nextElementSibling) {
                                    e.currentTarget.nextElementSibling.style.display = "flex";
                                  }
                                }}
                              />
                            ) : null}
                            <div
                              className={`w-10 h-10 rounded-full bg-zinc-800 border border-white/10 flex items-center justify-center text-indigo-400 font-bold text-sm shadow-inner group-hover:border-indigo-500/50 transition-colors shrink-0 ${photoUrl ? "hidden" : ""}`}
                            >
                              {memberInitial}
                            </div>
                            <span className="text-sm text-zinc-300 font-medium truncate flex-1">
                              {memberName}
                              {isCurrentUser && <span className="ml-2 text-[10px] text-indigo-400 font-bold uppercase">(You)</span>}
                            </span>
                            <ArrowUpRight className="w-4 h-4 text-zinc-500 group-hover:text-indigo-400 transition-colors shrink-0" />
                          </div>
                        </Link>
                      </div>
                    );
                  })
                ) : (
                  <p className="text-zinc-500 italic text-sm py-4">
                    Flying solo?
                  </p>
                )}
              </div>

              {/* Member Actions */}
              <div className="grid grid-cols-2 gap-4 mt-8 pt-6 border-t border-white/5">
                <button
                  onClick={() => {
                    setShowCrewPopup(false);
                    handleAddMember();
                  }}
                  className="flex items-center justify-center gap-2 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-bold uppercase transition-all active:scale-95"
                >
                  + Add Member
                </button>
                <button
                  onClick={() => {
                    setShowCrewPopup(false);
                    handleRemoveMember();
                  }}
                  className="flex items-center justify-center gap-2 py-2.5 rounded-xl border border-zinc-700 hover:bg-zinc-800 text-zinc-400 text-xs font-bold uppercase transition-all active:scale-95"
                >
                  - Remove
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
    </div>
  );
};

export default TripDetails;
