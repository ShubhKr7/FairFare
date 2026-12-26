import { useCallback } from "react";
import Cookies from "js-cookie";
import toast from "react-hot-toast";
import axios from "axios";
import { clearDashboardSnapshot } from "../../utils/dashboardCache";
import { clearAppLock } from "../../utils/appLock";

const API_BASE = import.meta.env.VITE_API_BASE_URL;

export const useSignOut = (userId, setShowSignOutConfirm, navigate) => {
  const handleSignOut = useCallback(async () => {
    if (!navigator.onLine) {
      await clearDashboardSnapshot(userId);
      Cookies.remove("id");
      Cookies.remove("authToken");
      Cookies.remove("last4");
      clearAppLock();
      localStorage.removeItem("user");
      setShowSignOutConfirm(false);
      navigate("/");
      toast.success("Signed out successfully");
      return;
    }
    try {
      const response = await axios.post(`${API_BASE}/user/remove-fcm-token`, {
        userId,
      });
      if (response.status === 200) {
        await clearDashboardSnapshot(userId);
        Cookies.remove("id");
        Cookies.remove("authToken");
        Cookies.remove("last4");
        clearAppLock();
        localStorage.removeItem("user");
        setShowSignOutConfirm(false);
        navigate("/");
        toast.success("Signed out successfully");
      }
    } catch (error) {
      console.error("Sign out error", error);
      toast.error("Error signing out. Please try again.");
    }
  }, [userId, setShowSignOutConfirm, navigate]);

  return { handleSignOut };
};
