import { useState, useCallback } from "react";

/**
 * Custom hooks that own ALL useState for the Login page.
 * The page component receives everything through returned values —
 * zero useState live on it.
 */

// --- useLoginFormState ---
export const useLoginFormState = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const toggleShowPassword = useCallback(
    () => setShowPassword((prev) => !prev),
    []
  );

  return {
    email,
    setEmail,
    password,
    setPassword,
    showPassword,
    toggleShowPassword,
  };
};

// --- useLoginLoadingState ---
export const useLoginLoadingState = () => {
  const [loading, setLoading] = useState(false);

  return { loading, setLoading };
};

// --- useLoginRedirectState ---
// Reads the ?redirect= query param (with dashboard fallback) for the
// post-login destination.
export const useLoginRedirectState = (location) => {
  const queryParams = new URLSearchParams(location.search);
  const redirectPath = queryParams.get("redirect") || "/dashboard";

  return { redirectPath };
};

// --- combined hook ---
export const useLoginStates = () => {
  const formState = useLoginFormState();
  const loadingState = useLoginLoadingState();

  return { ...formState, ...loadingState };
};
