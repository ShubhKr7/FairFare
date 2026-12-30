import { useCallback } from "react";
import Cookies from "js-cookie";
import { toast } from "react-hot-toast";
import api from "../../utils/api";
import { auth, googleProvider } from "../../../firebase";
import { signInWithPopup } from "firebase/auth";

// Human-readable message for a failed Google sign-in.
const googleAuthErrorMessage = (error) =>
  error.response?.data?.message || "Google Authentication failed";

/**
 * Google sign-up controller for the Sign Up page.
 *
 * useHandleGoogleAuth(navigate, setLoading)
 *   - handleGoogleAuth(): opens the Firebase Google popup, exchanges the
 *     idToken with the backend, stores the user id + JWT in cookies on
 *     success, and redirects to `/setup-profile`.
 */
export const useHandleGoogleAuth = (navigate, setLoading) => {
  const handleGoogleAuth = useCallback(async () => {
    try {
      setLoading(true);
      const result = await signInWithPopup(auth, googleProvider);
      const idToken = await result.user.getIdToken();

      const response = await api.post(`/user/google-auth`, {
        idToken,
      });

      if (response.status === 200) {
        const { id, token } = response.data;

        // Set cookies
        if (id) Cookies.set("id", id, { expires: 365 });
        if (token) {
          Cookies.set("authToken", token, {
            expires: 365,
            secure: true,
            sameSite: "strict",
          });
        }

        toast.success("Successfully authenticated with Google!");
        navigate("/setup-profile");
      }
    } catch (error) {
      console.error("Google Auth Error:", error);
      toast.error(googleAuthErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, [navigate, setLoading]);

  return { handleGoogleAuth };
};
