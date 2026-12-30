import { useCallback } from "react";
import axios from "axios";
import { toast } from "react-hot-toast";

const API_BASE = import.meta.env.VITE_API_BASE_URL;

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * "Send Verification Code" controller for the Sign Up page.
 *
 * useHandleOtpSend(email, username, password, agreed, usernameAvailable,
 *                  checkingUsername, setLoading, setOtpSent, setOtpGenerated)
 *   - handleOtpSend(): validates the form (all fields, username
 *     availability, email format, terms agreement) and posts
 *     `${API_BASE}/user/send-otp`.
 */
export const useHandleOtpSend = (
  email,
  username,
  password,
  agreed,
  usernameAvailable,
  checkingUsername,
  setLoading,
  setOtpSent,
  setOtpGenerated
) => {
  const handleOtpSend = useCallback(async () => {
    if (!email || !username || !password) {
      toast.error("Please fill in all fields.");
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

    if (!agreed) {
      toast.error("Please agree to the Terms and Privacy Policy.");
      return;
    }

    setLoading(true);
    try {
      const response = await axios.post(
        `${API_BASE}/user/send-otp`,
        {
          email,
          username,
        }
      );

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
        console.log(error);
      }
    } finally {
      setLoading(false);
    }
  }, [
    email,
    username,
    password,
    agreed,
    usernameAvailable,
    checkingUsername,
    setLoading,
    setOtpSent,
    setOtpGenerated,
  ]);

  return { handleOtpSend };
};
