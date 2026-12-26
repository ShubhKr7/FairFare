import { useCallback } from "react";
import Cookies from "js-cookie";
import { toast } from "react-hot-toast";
import api from "../../utils/api";
import { auth, googleProvider } from "../../../firebase";
import { signInWithPopup } from "firebase/auth";
import { fetchAppLockState } from "../../utils/appLock";

// Human-readable message for a failed Google sign-in.
const googleAuthErrorMessage = (error) =>
  error.response?.data?.message || "Google Authentication failed";

// Persists the session cookies. Note: the secure flag is disabled in
// development (HTTP) to allow cookies over localhost.
const storeAuthCookies = (id, token) => {
  if (id) Cookies.set("id", id, { expires: 365 });
  if (token) {
    Cookies.set("authToken", token, {
      expires: 365,
      secure: !import.meta.env.DEV,
      sameSite: "strict",
    });
  }
};

/**
 * Google sign-in controller for the Login page.
 *
 * useHandleGoogleAuth(navigate, redirectPath, setLoading)
 *   - handleGoogleAuth(): opens the Firebase Google popup, exchanges the
 *     idToken with the backend, stores the user id + JWT in cookies,
 *     restores the app-lock credentialId, and redirects.
 */
export const useHandleGoogleAuth = (navigate, redirectPath, setLoading) => {
  // Runs once the backend has accepted the idToken.
  const completeAuth = async (response) => {
    if (response.status !== 200) return;
    storeAuthCookies(response.data.id, response.data.token);
    // Fetch app lock state from backend to restore credentialId
    await fetchAppLockState();
    toast.success("Successfully logged in with Google!");
    navigate(redirectPath);
  };

  const handleGoogleAuth = useCallback(async () => {
    try {
      setLoading(true);
      const result = await signInWithPopup(auth, googleProvider);
      const idToken = await result.user.getIdToken();
      const response = await api.post(`/user/google-auth`, { idToken });
      await completeAuth(response);
    } catch (error) {
      console.error("Google Auth Error:", error);
      toast.error(googleAuthErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, [navigate, redirectPath, setLoading]);

  return { handleGoogleAuth };
};
