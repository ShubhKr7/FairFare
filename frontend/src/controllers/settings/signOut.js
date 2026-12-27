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
      const response = await axios.post(`${API_BASE}/user/remove-fcm-token`, {
        userId,
      });
      if (response.status === 200) {
        await performLocalCleanup();
      } else if (response.status === 401) {
        // Even if unauthenticated, still perform local cleanup
        await performLocalCleanup();
      }
      // For other error statuses (500, etc.), do not perform local cleanup
    } catch (error) {
      console.error("Sign out error", error);
      // Network errors also do not trigger local cleanup to preserve existing behavior
    }
  }, [userId, setShowSignOutConfirm, navigate]);

  return { handleSignOut };
};
