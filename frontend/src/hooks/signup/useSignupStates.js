import { useState, useCallback } from "react";

/**
 * Custom hooks that own ALL useState for the Sign Up page.
 * The page component receives everything through returned values —
 * zero useState live on it.
 */

// --- useSignupFormState ---
export const useSignupFormState = () => {
  const [username, setUserName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [agreed, setAgreed] = useState(false);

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

  return { otp, setOtp, otpSent, setOtpSent, otpGenerated, setOtpGenerated };
};

// --- useSignupLoadingState ---
export const useSignupLoadingState = () => {
  const [loading, setLoading] = useState(false);

  return { loading, setLoading };
};

// --- useModalState ---
export const useModalState = () => {
  const [activeModal, setActiveModal] = useState(null); // 'privacy' | 'terms' | null
  const [isSummarizing, setIsSummarizing] = useState(false);
  const [showSummary, setShowSummary] = useState(false);
  const [thinkingText, setThinkingText] = useState("");
  const [summaryTemplateIndex, setSummaryTemplateIndex] = useState(0);

  return {
    activeModal,
    setActiveModal,
    isSummarizing,
    setIsSummarizing,
    showSummary,
    setShowSummary,
    thinkingText,
    setThinkingText,
    summaryTemplateIndex,
    setSummaryTemplateIndex,
  };
};

// --- useLegalDocsState ---
// State for fetched legal documents
export const useLegalDocsState = () => {
  const [termsContent, setTermsContent] = useState(null);
  const [privacyContent, setPrivacyContent] = useState(null);
  const [loadingDocs, setLoadingDocs] = useState(true);

  return {
    termsContent,
    setTermsContent,
    privacyContent,
    setPrivacyContent,
    loadingDocs,
    setLoadingDocs,
  };
};

// --- useUsernameCheckState ---
export const useUsernameCheckState = () => {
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
export const useSignupStates = () => {
  const formState = useSignupFormState();
  const otpState = useOtpState();
  const loadingState = useSignupLoadingState();
  const modalState = useModalState();
  const legalDocsState = useLegalDocsState();
  const usernameCheckState = useUsernameCheckState();

  return {
    ...formState,
    ...otpState,
    ...loadingState,
    ...modalState,
    ...legalDocsState,
    ...usernameCheckState,
  };
};
