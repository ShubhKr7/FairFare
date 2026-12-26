import { useCallback } from "react";
import Cookies from "js-cookie";
import toast from "react-hot-toast";
import axios from "axios";
import { clearDashboardSnapshot } from "../../utils/dashboardCache";
import { clearAppLock } from "../../utils/appLock";

const API_BASE = import.meta.env.VITE_API_BASE_URL;

export const useSignOut = (userId, setShowSignOutConfirm, navigate) => {
  const handleSignOut = useCallback(async () => {
    const performLocalCleanup = async () => {
      await clearDashboardSnapshot(userId);
      Cookies.remove("id");
      Cookies.remove("authToken");
      Cookies.remove("last4");
      clearAppLock();
      localStorage.removeItem("user");
      setShowSignOutConfirm(false);
      navigate("/");
      toast.success("Signed out successfully");
    };

    if (!navigator.onLine) {
      await performLocalCleanup();
      return;
    }

    try {
      await axios.post(`${API_BASE}/user/remove-fcm-token`, {
        userId,
      });
    } catch (error) {
      console.error("Sign out error", error);
      // Even if removing FCM token fails (e.g. 401), we should still sign out locally
    } finally {
      await performLocalCleanup();
    }
  }, [userId, setShowSignOutConfirm, navigate]);

  return { handleSignOut };
};
