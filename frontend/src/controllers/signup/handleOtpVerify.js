import { useCallback } from "react";
import axios from "axios";
import Cookies from "js-cookie";
import { toast } from "react-hot-toast";

const API_BASE = import.meta.env.VITE_API_BASE_URL;

/**
 * "Verify & Complete" controller for the Sign Up page.
 *
 * useHandleOtpVerify(email, otp, otpGenerated, password, username, navigate)
 *   - handleOtpVerify(): posts the OTP to `${API_BASE}/user/verify-otp`,
 *     stores the user id + JWT in cookies on success, and redirects to
 *     `/setup-profile`.
 */
export const useHandleOtpVerify = (
  email,
  otp,
  otpGenerated,
  password,
  username,
  navigate
) => {
  const handleOtpVerify = useCallback(async () => {
    try {
      const response = await axios.post(
        `${API_BASE}/user/verify-otp`,
        {
          email,
          otp,
          otpGenerated,
          password,
          username,
        }
      );

      if (response.status === 200) {
        const { id, token } = response.data; // ✅ token expected from backend

        // existing behaviour: keep this
        Cookies.set("id", id, { expires: 365 });

        // ✅ NEW: store JWT in a secure cookie (frontend-readable)
        if (token) {
          Cookies.set("authToken", token, {
            expires: 365,
            secure: true,
            sameSite: "strict",
          });
        }

        navigate("/setup-profile");
      }
    } catch (error) {
      console.error("Error verifying OTP:", error);
      toast.error("OTP verification failed.");
    }
  }, [email, otp, otpGenerated, password, username, navigate]);

  return { handleOtpVerify };
};
