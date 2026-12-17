import { useCallback } from "react";
import axios from "axios";
import Cookies from "js-cookie";
import { clearDashboardSnapshot } from "../../utils/dashboardCache";
import { clearAppLock } from "../../utils/appLock";

const API_BASE = import.meta.env.VITE_API_BASE_URL;

/**
 * Sign out controller.
 *
 * useSignOut(setShowSignOutConfirm, navigate)
 *   - handleSignOut(): handles the sign out process
 */
export const useSignOut = (setShowSignOutConfirm, navigate) => {
  const clearAuth = useCallback(async (userId) => {
    await clearDashboardSnapshot(userId);
    Cookies.remove("id");
    Cookies.remove("authToken");
    Cookies.remove("last4");
    clearAppLock();
    localStorage.removeItem("user");
    navigate("/");
  }, [navigate]);

  const removeFcmToken = useCallback(async (userId) => {
    const response = await axios.post(`${API_BASE}/user/remove-fcm-token`, {
      userId: userId,
    });
    return response.status === 200;
  }, []);

  const handleSignOut = useCallback(async () => {
    console.log("Sign out");
    const userId = Cookies.get("id");

    if (!navigator.onLine) {
      await clearAuth(userId);
      return { ok: true, message: "Signed out successfully" };
    }

    try {
      const success = await removeFcmToken(userId);
      if (success) {
        await clearAuth(userId);
        return { ok: true, message: "Signed out successfully" };
      }
    } catch (error) {
      console.error("Sign out error", error);
    }
    return { ok: false, error: "Error signing out. Please try again." };
  }, [clearAuth, removeFcmToken]);

  const handleSignOutConfirm = useCallback(() => {
    setShowSignOutConfirm(false);
    return handleSignOut();
  }, [setShowSignOutConfirm, handleSignOut]);

  return { handleSignOut, handleSignOutConfirm };
};