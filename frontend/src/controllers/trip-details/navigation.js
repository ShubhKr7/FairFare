import { useCallback } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import api from "../../utils/api";
import Cookies from "js-cookie";

const API_BASE = import.meta.env.VITE_API_BASE_URL;

/**
 * Main navigation handlers controller.
 */
export const useNavigation = (tripId, members, navigate) => {
  const handleBackClick = useCallback(() => {
    localStorage.removeItem("tripMembers");
    localStorage.removeItem("currentGroup");
    navigate(`/dashboard`);
  }, [navigate]);

  const handleAddMember = useCallback(() => {
    navigate(`/add-members/${tripId}`);
  }, [navigate, tripId]);

  const handleRemoveMember = useCallback(() => {
    if (members.length <= 1) {
      toast.error("You must have at least one more member in the group.");
      return;
    }
    navigate(`/remove-members/${tripId}`);
  }, [navigate, tripId, members.length]);

  const handleAddExpenseClick = useCallback(
    (currentMembers) => {
      if (currentMembers.length <= 1) {
        toast.error(
          "Please add at least one more member to the group before adding an expense."
        );
        return;
      }
      navigate("/add-expense", {
        state: { members: currentMembers, propGroupId: tripId },
      });
    },
    [navigate, tripId]
  );

  return {
    handleBackClick,
    handleAddMember,
    handleRemoveMember,
    handleAddExpenseClick,
  };
};

/**
 * Archive toggle controller.
 */
export const useArchiveToggle = (
  tripId,
  setIsArchiving,
  navigate
) => {
  const handleToggleArchive = useCallback(
    async (isArchived, setTripDetails) => {
      setIsArchiving(true);
      try {
        const userId = Cookies.get("id");
        if (isArchived) {
          await api.put(`${API_BASE}/group/unarchive/${tripId}`, { userId });
          const refreshRes = await api.get(`${API_BASE}/group/get-group/${tripId}`);
          setTripDetails(refreshRes.data);
          toast.success("Group unarchived! It's back in your trips list.");
        } else {
          await api.put(`${API_BASE}/group/archive/${tripId}`, { userId });
          toast.success("Group archived. Find it anytime in Archived Trips.");
          localStorage.removeItem("tripMembers");
          localStorage.removeItem("currentGroup");
          navigate("/dashboard");
        }
      } catch (err) {
        console.error("Archive toggle error:", err);
        toast.error(
          isArchived
            ? "Failed to unarchive group."
            : "Failed to archive group."
        );
      } finally {
        setIsArchiving(false);
      }
    },
    [tripId, setIsArchiving, navigate]
  );

  return { handleToggleArchive };
};

/**
 * Leave group controller.
 */
export const useLeaveGroup = (tripId, members, navigate) => {
  const handleLeaveGroup = useCallback(
    async () => {
      if (members.length <= 1) {
        toast.error("You cannot leave the group as you are the only member.");
        return;
      }
      try {
        const storedUser = localStorage.getItem("user");
        const user = JSON.parse(storedUser);
        const currentUserId = user._id;
        const res = await api.post(`${API_BASE}/group/remove-members/${tripId}`, {
          members: [currentUserId],
        });

        if (res.status !== 200) {
          toast.error("Failed to leave group. Try again.");
          return;
        }

        toast.success("You left the group successfully!");
        localStorage.removeItem("tripMembers");
        localStorage.removeItem("currentGroup");
        navigate("/dashboard");
      } catch (error) {
        console.error("Leave Group Error:", error);
        toast.error("An error occurred while leaving the group.");
      }
    },
    [tripId, members, navigate]
  );

  return { handleLeaveGroup };
};