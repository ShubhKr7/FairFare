import { useCallback } from "react";
import Cookies from "js-cookie";
import api from "../../utils/api";

const API_BASE = import.meta.env.VITE_API_BASE_URL;

/**
 * "Verify & complete" controller for the ReferralSignUp page.
 *
 * useHandleOtpVerify({ email, otp, otpGenerated, password, username,
 *                      referId, navigate })
 *   - handleOtpVerify(): posts the OTP to `${API_BASE}/user/verify-otp`,
 *     stores the user id + JWT in cookies, and redirects to the profile
 *     setup step.
 */
export const useHandleOtpVerify = ({
  email,
  otp,
  otpGenerated,
  password,
  username,
  referId,
  navigate,
}) => {
  const handleOtpVerify = useCallback(async () => {
    try {
      const response = await api.post(`${API_BASE}/user/verify-otp`, {
        email,
        otp,
        otpGenerated,
        password,
        username,
        referId,
      });

      if (response.status === 200) {
        const { id, token } = response.data;
        Cookies.set("id", id, { expires: 365 });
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
      alert("OTP verification failed.");
    }
  }, [email, otp, otpGenerated, password, username, referId, navigate]);

  return { handleOtpVerify };
};
