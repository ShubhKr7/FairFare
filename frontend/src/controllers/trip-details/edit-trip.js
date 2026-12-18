import { useCallback } from "react";
import toast from "react-hot-toast";
import api from "../../utils/api";
import { formatDateForPicker } from "../../utils/dateUtils";

const API_BASE = import.meta.env.VITE_API_BASE_URL;

/**
 * Save edited trip details controller.
 */
export const useSaveTrip = (
  tripId,
  editName,
  editDescription,
  editFrom,
  editTo,
  setSaving,
  setIsEditing,
  setTripDetails
) => {
  const saveEditing = useCallback(async () => {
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
  }, [
    tripId,
    editName,
    editDescription,
    editFrom,
    editTo,
    setSaving,
    setIsEditing,
    setTripDetails,
  ]);

  return { saveEditing };
};

/**
 * Start editing trip details.
 */
export const useStartEditing = (tripDetails, setEditName, setEditDescription, setEditFrom, setEditTo, setIsEditing) => {
  const startEditing = useCallback(() => {
    setEditName(tripDetails?.name || "");
    setEditDescription(tripDetails?.description || "");
    setEditFrom(formatDateForPicker(tripDetails?.from));
    setEditTo(formatDateForPicker(tripDetails?.to));
    setIsEditing(true);
  }, [tripDetails, setEditName, setEditDescription, setEditFrom, setEditTo, setIsEditing]);

  return { startEditing };
};

/**
 * Cancel editing trip details.
 */
export const useCancelEditing = (setIsEditing) => {
  const cancelEditing = useCallback(() => {
    setIsEditing(false);
  }, [setIsEditing]);

  return { cancelEditing };
};