import { useState, useCallback } from "react";

/**
 * Custom hooks that own ALL useState for the ReferralSignUp page.
 * The page component receives everything through returned values —
 * zero useState live on it.
 */

// --- useReferralFormState ---
export const useReferralFormState = () => {
  const [username, setUserName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [agreed, setAgreed] = useState(false); // Terms & Privacy consent

  const toggleShowPassword = useCallback(
    () => setShowPassword((prev) => !prev),
    []
  );

  return {
    username,
    setUserName,
    email,
    setEmail,
    password,
    setPassword,
    showPassword,
    toggleShowPassword,
    agreed,
    setAgreed,
  };
};

// --- useOtpState ---
export const useOtpState = () => {
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otpGenerated, setOtpGenerated] = useState("");

  return {
    otp,
    setOtp,
    otpSent,
    setOtpSent,
    otpGenerated,
    setOtpGenerated,
  };
};

// --- useReferralLoadingState ---
export const useReferralLoadingState = () => {
  const [loading, setLoading] = useState(false);

  return { loading, setLoading };
};

// --- useUsernameAvailabilityState ---
export const useUsernameAvailabilityState = () => {
  const [usernameAvailable, setUsernameAvailable] = useState(null);
  const [checkingUsername, setCheckingUsername] = useState(false);

  return {
    usernameAvailable,
    setUsernameAvailable,
    checkingUsername,
    setCheckingUsername,
  };
};

// --- combined hook ---
export const useReferralSignUpStates = () => {
  const formState = useReferralFormState();
  const otpState = useOtpState();
  const loadingState = useReferralLoadingState();
  const availabilityState = useUsernameAvailabilityState();

  return {
    ...formState,
    ...otpState,
    ...loadingState,
    ...availabilityState,
  };
};
