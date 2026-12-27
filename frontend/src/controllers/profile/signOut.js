import { useCallback } from "react";
import axios from "axios";
import Cookies from "js-cookie";
import { clearDashboardSnapshot, clearPersonalExpensesCache, clearFriendExpensesCache } from "../../utils/dashboardCache";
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
    await clearPersonalExpensesCache(userId);
    await clearFriendExpensesCache(userId);
    Cookies.remove("id");
    Cookies.remove("authToken");
    Cookies.remove("last4");
    clearAppLock();
    localStorage.removeItem("user");
    navigate("/");
  }, [navigate]);

  const removeFcmToken = useCallback(async (userId) => {
    const response = await axios
      .post(`${API_BASE}/user/remove-fcm-token`, { userId: userId })
      .catch(() => null);
    return response?.status === 200;
  }, []);

  // Explicit signout: server-side revoke the long-lived JWT so it stops
  // working even if it outlives the local cookies. Best-effort — local
  // cleanup always runs, so the user is never stuck.
  const revokeSession = useCallback(async () => {
    const token = Cookies.get("authToken");
    const id = Cookies.get("id");
    if (!token) return;
    await axios
      .post(`${API_BASE}/user/logout`, {}, {
        headers: { Authorization: `Bearer ${token}`, id: String(id) },
      })
      .catch(() => {});
  }, []);

  const handleSignOut = useCallback(async () => {
    console.log("Sign out");
    const userId = Cookies.get("id");

    if (!navigator.onLine) {
      await clearAuth(userId);
      return { ok: true, message: "Signed out successfully" };
    }

    try {
      await revokeSession();
      await removeFcmToken(userId);
      await clearAuth(userId);
      return { ok: true, message: "Signed out successfully" };
    } catch (error) {
      console.error("Sign out error", error);
      // Server call failed — still clear local state so the user can get out.
      await clearAuth(userId);
      return { ok: false, error: "Signed out locally; server session may remain." };
    }
  }, [clearAuth, removeFcmToken, revokeSession]);

  const handleSignOutConfirm = useCallback(() => {
    setShowSignOutConfirm(false);
    return handleSignOut();
  }, [setShowSignOutConfirm, handleSignOut]);

  return { handleSignOut, handleSignOutConfirm };
};