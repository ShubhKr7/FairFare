import { useCallback } from "react";
import toast from "react-hot-toast";
import api from "../../utils/api";

const API_BASE = import.meta.env.VITE_API_BASE_URL;

/**
 * Handle banner upload controller.
 */
export const useHandleBannerUpload = (tripId, setTripDetails, setIsUploadingBanner) => {
  const handleBannerUpload = useCallback(
    async (e) => {
      const file = e.target.files[0];
      if (!file) return;

      if (!file.type.startsWith("image/")) {
        toast.error("Please upload an image file.");
        return;
      }

      const formData = new FormData();
      formData.append("banner", file);

      setIsUploadingBanner(true);
      try {
        const res = await api.put(`${API_BASE}/group/${tripId}/banner`, formData, {
          headers: { "Content-Type": "multipart/form-data" },
        });

        if (res.status === 200) {
          setTripDetails((prev) => ({
            ...prev,
            bannerUrl: res.data.group.bannerUrl,
            bannerId: res.data.group.bannerId,
          }));
          toast.success("Banner updated successfully!");
        }
      } catch (err) {
        console.error("Banner upload error:", err);
        toast.error("Failed to upload banner.");
      } finally {
        setIsUploadingBanner(false);
      }
    },
    [tripId, setTripDetails, setIsUploadingBanner]
  );

  return { handleBannerUpload };
};

/**
 * Handle banner delete controller.
 */
export const useHandleBannerDelete = (tripId, tripDetails, setTripDetails, setIsUploadingBanner) => {
  const handleBannerDelete = useCallback(async () => {
    if (!tripDetails?.bannerUrl) return;
    setIsUploadingBanner(true);
    try {
      const res = await api.delete(`${API_BASE}/group/${tripId}/banner`);
      if (res.status === 200) {
        setTripDetails((prev) => ({ ...prev, bannerUrl: null, bannerId: null }));
        toast.success("Banner removed!");
      }
    } catch (err) {
      console.error("Banner delete error:", err);
      toast.error("Failed to remove banner.");
    } finally {
      setIsUploadingBanner(false);
    }
  }, [tripId, tripDetails, setTripDetails, setIsUploadingBanner]);

  return { handleBannerDelete };
};