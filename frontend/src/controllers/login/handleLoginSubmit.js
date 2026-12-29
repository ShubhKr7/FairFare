import { useCallback } from "react";
import axios from "axios";
import Cookies from "js-cookie";
import { toast } from "react-hot-toast";
import { fetchAppLockState } from "../../utils/appLock";

const API_BASE = import.meta.env.VITE_API_BASE_URL;

// Human-readable message for a failed login (falls back to a generic one).
const loginErrorMessage = (error) =>
  error.response?.data?.message || "Login failed";

/**
 * Email/password login controller for the Login page.
 *
 * useHandleLoginSubmit(email, password, navigate, redirectPath, setLoading)
 *   - handleSubmit(e): validates the form, posts the credentials to
 *     `${API_BASE}/user/log-in`, stores the user id + JWT in cookies,
 *     restores the app-lock credentialId, and redirects.
 */
export const useHandleLoginSubmit = (
  email,
  password,
  navigate,
  redirectPath,
  setLoading
) => {
  // True when either field is still empty.
  const missingCredentials = () => !email || !password;

  // Persists the session cookies. Note: the secure flag is disabled in
  // development (HTTP) to allow cookies over localhost.
  const storeSessionCookies = (user, token) => {
    Cookies.set("id", user._id, { expires: 365 });
    if (token) {
      Cookies.set("authToken", token, {
        expires: 365,
        secure: !import.meta.env.DEV,
        sameSite: "strict",
      });
    }
  };

  // Finishes a successful response: cookies, app-lock restore, redirect.
  const completeLogin = async (user, token) => {
    if (!user) return;
    storeSessionCookies(user, token);
    await fetchAppLockState();
    navigate(redirectPath);
  };

  // Posts the credentials and reports failures; success completes the login.
  const postLogin = async () => {
    try {
      const response = await axios.post(`${API_BASE}/user/log-in`, {
        email,
        password,
      });
      await completeLogin(response.data.user, response.data.token);
    } catch (error) {
      console.error("Error logging in:", error);
      toast.error(loginErrorMessage(error));
    }
  };

  const handleSubmit = useCallback(
    async (e) => {
      e.preventDefault();
      if (missingCredentials()) {
        toast.error("Please fill in all fields.");
        return;
      }

      setLoading(true);
      await postLogin();
      setLoading(false);
    },
    [email, password, navigate, redirectPath, setLoading]
  );

  return { handleSubmit };
};
