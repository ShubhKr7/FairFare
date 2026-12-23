import { useEffect } from "react";
import api from "../../utils/api";
import Cookies from "js-cookie";
import toast from "react-hot-toast";

/**
 * Fetches trips (group mode) and friends (friends mode) lazily on mode
 * change, and seeds paidBy with the current user id.
 */
export const useFetchQuickAddData = ({
  mode,
  trips,
  friends,
  setTrips,
  setTripsLoading,
  setFriends,
  setFriendsLoading,
  setPaidBy,
}) => {
  const fetchTrips = async () => {
    try {
      setTripsLoading(true);
      const userId = Cookies.get("id");
      if (!userId) return;
      const response = await api.get(`/group/user-groups/${userId}`);
      if (response.status === 200 && Array.isArray(response.data)) {
        const validGroups = response.data.filter(g => g !== null && g.name);
        setTrips(validGroups);
      }
    } catch (error) {
      console.error("Failed to load trips:", error);
    } finally {
      setTripsLoading(false);
    }
  };

  const fetchFriends = async () => {
    try {
      setFriendsLoading(true);
      const userId = Cookies.get("id");
      const response = await api.get(`/user/${userId}`);
      if (response.status === 200 && response.data.user) {
        setFriends(response.data.user.friends || []);
      }
    } catch (error) {
      console.error("Failed to load friends:", error);
      toast.error("Failed to load friends list");
    } finally {
      setFriendsLoading(false);
    }
  };

  // Fetch data based on mode
  useEffect(() => {
    const currentUserId = Cookies.get("id");
    if (currentUserId) setPaidBy(currentUserId);

    if (mode === "group" && trips.length === 0) {
      fetchTrips();
    } else if (mode === "friends" && friends.length === 0) {
      fetchFriends();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  return { fetchTrips, fetchFriends };
};

/**
 * Applies an external handoff (e.g. UPI screenshot scanner) into the form
 * state whenever the modal opens with a prefill payload.
 */
export const usePrefillEffect = ({
  isOpen,
  prefill,
  setDescription,
  setAmount,
  setSelectedFriends,
  setIsFriendsFormOpen,
  prefillImageRef,
  setShowManual,
}) => {
  useEffect(() => {
    if (isOpen && prefill) {
      if (prefill.description) setDescription(prefill.description);
      if (prefill.amount) setAmount(prefill.amount);
      if (Array.isArray(prefill.friends) && prefill.friends.length > 0) {
        setSelectedFriends(prefill.friends);
        setIsFriendsFormOpen(true);
      }
      // Carry the UPI screenshot's base64 data URL through (in-transit
      // only) so the friends submit can post the raw file; the backend
      // uploads it to Cloudinary at submit time and stores just the URL.
      prefillImageRef.current =
        typeof prefill?.image === "string" && prefill.image.startsWith("data:")
          ? prefill.image
          : null;
      // Show the manual fields so the prefilled values are visible/editable
      setShowManual(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  return {};
};
