import { useCallback } from "react";
import Cookies from "js-cookie";
import toast from "react-hot-toast";
import api from "../../utils/api";
import { auth, googleProvider } from "../../../firebase";
import { signInWithPopup } from "firebase/auth";

// Human-readable message for a failed Google sign-in.
const googleAuthErrorMessage = (error) =>
  error.response?.data?.message || "Google Authentication failed";

// Persists the session cookies after a successful auth response.
const storeAuthCookies = (id, token) => {
  if (id) Cookies.set("id", id, { expires: 365 });
  if (token) {
    Cookies.set("authToken", token, {
      expires: 365,
      secure: true,
      sameSite: "strict",
    });
  }
};

/**
 * Google sign-up controller for the ReferralSignUp page.
 *
 * useHandleGoogleAuth(referId, navigate, setLoading, agreed)
 *   - handleGoogleAuth(): requires the Terms & Privacy consent, then opens
 *     the Firebase Google popup, exchanges the idToken with the backend
 *     (passing the referral id), stores the user id + JWT in cookies,
 *     and redirects to profile setup.
 */
export const useHandleGoogleAuth = (referId, navigate, setLoading, agreed) => {
  const handleGoogleAuth = useCallback(async () => {
    if (!agreed) {
      toast.error("Please agree to the Terms and Privacy Policy.");
      return;
    }

    try {
      setLoading(true);
      const result = await signInWithPopup(auth, googleProvider);
      const idToken = await result.user.getIdToken();

      const response = await api.post(`/user/google-auth`, {
        idToken,
        referId,
      });

      if (response.status === 200) {
        const { id, token } = response.data;
        storeAuthCookies(id, token);
        toast.success("Successfully authenticated with Google!");
        navigate("/setup-profile");
      }
    } catch (error) {
      console.error("Google Auth Error:", error);
      toast.error(googleAuthErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, [referId, navigate, setLoading, agreed]);

  return { handleGoogleAuth };
};
