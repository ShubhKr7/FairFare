import { useCallback } from "react";
import Cookies from "js-cookie";
import toast from "react-hot-toast";
import axios from "axios";
import { clearDashboardSnapshot, clearPersonalExpensesCache, clearFriendExpensesCache } from "../../utils/dashboardCache";
import { clearAppLock } from "../../utils/appLock";

const API_BASE = import.meta.env.VITE_API_BASE_URL;

export const useSignOut = (userId, setShowSignOutConfirm, navigate) => {
  const handleSignOut = useCallback(async () => {
    const performLocalCleanup = async () => {
      await clearDashboardSnapshot(userId);
      await clearPersonalExpensesCache(userId);
      await clearFriendExpensesCache(userId);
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
      const token = Cookies.get("authToken");
      await axios.post(
        `${API_BASE}/user/remove-fcm-token`,
        { userId },
        { headers: token ? { Authorization: `Bearer ${token}` } : {} }
      );
    } catch (error) {
      // Removing the push token is best effort. A stale/expired session must
      // never prevent the user from clearing local credentials and signing out.
      console.warn("Could not remove FCM token during sign out", error);
    }

    await performLocalCleanup();
  }, [userId, setShowSignOutConfirm, navigate]);

  return { handleSignOut };
};
