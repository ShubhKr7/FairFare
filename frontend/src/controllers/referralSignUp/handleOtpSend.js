import { useCallback } from "react";
import toast from "react-hot-toast";
import api from "../../utils/api";

const API_BASE = import.meta.env.VITE_API_BASE_URL;

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * "Send verification code" controller for the ReferralSignUp page.
 *
 * useHandleOtpSend({ email, username, password, usernameAvailable,
 *                    checkingUsername, agreed, setLoading,
 *                    setOtpSent, setOtpGenerated })
 *   - handleOtpSend(): validates the fields (including the live username
 *     availability and the Terms & Privacy consent), posts to
 *     `${API_BASE}/user/send-otp`, and flags the
 *     OTP section so the user can enter the code.
 */
export const useHandleOtpSend = ({
  email,
  username,
  password,
  usernameAvailable,
  checkingUsername,
  agreed,
  setLoading,
  setOtpSent,
  setOtpGenerated,
}) => {
  const handleOtpSend = useCallback(async () => {
    if (!email || !username || !password) {
      alert("Please fill in all fields.");
      return;
    }

    if (!agreed) {
      toast.error("Please agree to the Terms and Privacy Policy.");
      return;
    }

    if (usernameAvailable === false) {
      toast.error("Username already taken. Please choose another one.");
      return;
    }

    if (checkingUsername) {
      toast.error("Still checking username availability. Please wait.");
      return;
    }

    if (!emailRegex.test(email)) {
      toast.error("Please enter a valid email address.");
      return;
    }

    setLoading(true);
    try {
      const response = await api.post(`${API_BASE}/user/send-otp`, {
        email,
        username,
      });

      if (response.status === 200) {
        setOtpSent(response.data.otp);
        setOtpGenerated(response.data.otp);
      }
    } catch (error) {
      if (error.response && error.response.status === 410) {
        toast.error("Email already Taken!");
      } else if (error.response && error.response.status === 400) {
        toast.error(error.response.data?.message || "Invalid request.");
      } else {
        toast.error("Failed to send OTP.");
      }
    } finally {
      setLoading(false);
    }
  }, [
    email,
    username,
    password,
    usernameAvailable,
    checkingUsername,
    agreed,
    setLoading,
    setOtpSent,
    setOtpGenerated,
  ]);

  return { handleOtpSend };
};
