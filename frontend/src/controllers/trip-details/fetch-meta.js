import { useEffect, useCallback } from "react";
import toast from "react-hot-toast";
import api from "../../utils/api";
import { formatDateForPicker } from "../../utils/dateUtils";

const API_BASE = import.meta.env.VITE_API_BASE_URL;

/**
 * Fetch trip metadata controller.
 * Fetches group details and members, updates localStorage.
 */
export const useFetchMeta = (
  tripId,
  setTripDetails,
  setMembers,
  setLoading
) => {
  const fetchMeta = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      try {
        const res = await api.get(`${API_BASE}/group/get-group/${tripId}`);
        setTripDetails(res.data);

        localStorage.setItem("currentGroup", JSON.stringify(res.data));

        const groupMembers = (res.data.members || []).map((m) => ({
          _id: m._id,
          username: m.username,
          profilePhotoUrl: m.profilePhotoUrl || null,
        }));

        localStorage.setItem("tripMembers", JSON.stringify(groupMembers));
        setMembers(groupMembers);
      } catch (e) {
        toast.error("Failed to load trip");
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [tripId, setTripDetails, setMembers, setLoading]
  );

  useEffect(() => {
    fetchMeta();
  }, [fetchMeta]);

  return { fetchMeta };
};

/**
 * Helper hook to format date display.
 */
export const useFormatDateDisplay = () => {
  const formatDateDisplay = (d) => {
    if (!d) return null;
    const date = new Date(d);
    if (isNaN(date.getTime())) return null;
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  return { formatDateDisplay };
};