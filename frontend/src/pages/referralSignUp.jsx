import {
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";

import { useReferralSignUpStates } from "../hooks/referralSignUp/useReferralSignUpStates";
import {
  useHandleScrollTop,
  useReferralMount,
  useCheckUsername,
  useHandleOtpChange,
  useHandleOtpSend,
  useHandleOtpVerify,
  useHandleGoogleAuth,
} from "../controllers/referralSignUp";
import {
  AuroraBackground,
  BackButton,
  SignUpCard,
} from "../components/referralSignUp";

/**
 * ReferralSignUp page — wiring only.
 * All state lives in hooks/referralSignUp, all behaviour in
 * controllers/referralSignUp, all UI in components/referralSignUp.
 */
const ReferralSignUp = () => {
  const navigate = useNavigate();
  const { referId } = useParams();
  const [searchParams] = useSearchParams();

  const {
    username,
    setUserName,
    showPassword,
    toggleShowPassword,
    email,
    setEmail,
    password,
    setPassword,
    otp,
    setOtp,
    otpSent,
    setOtpSent,
    otpGenerated,
    setOtpGenerated,
    loading,
    setLoading,
    usernameAvailable,
    setUsernameAvailable,
    checkingUsername,
    setCheckingUsername,
    agreed,
    setAgreed,
  } = useReferralSignUpStates();

  // --- Mount & debounced username check ---
  const { handleScrollTop } = useHandleScrollTop();

  useReferralMount(handleScrollTop, searchParams, setEmail);

  useCheckUsername(username, setUsernameAvailable, setCheckingUsername);

  // --- Input / action controllers ---
  const { handleOtpChange } = useHandleOtpChange(setOtp);

  const { handleOtpSend } = useHandleOtpSend({
    email,
    username,
    password,
    usernameAvailable,
    checkingUsername,
    agreed,
    setLoading,
    setOtpSent,
    setOtpGenerated,
  });

  const { handleOtpVerify } = useHandleOtpVerify({
    email,
    otp,
    otpGenerated,
    password,
    username,
    referId,
    navigate,
  });

  const { handleGoogleAuth } = useHandleGoogleAuth(
    referId,
    navigate,
    setLoading,
    agreed
  );

  // True when the ?email= query param matches the current email value.
  const prefilledEmail =
    searchParams.get("email") !== null &&
    email === searchParams.get("email");

  return (
    <div className="relative min-h-screen w-full bg-[#0a0a0a] overflow-hidden flex items-center justify-center selection:bg-indigo-500/30 selection:text-indigo-200">
      {/* --- BACKGROUND: The Digital Aurora --- */}
      <AuroraBackground />

      {/* --- NAVIGATION: Back Button --- */}
      <BackButton />

      {/* --- MAIN CARD --- */}
      <SignUpCard
        formProps={{
          username,
          onUsernameChange: (e) => setUserName(e.target.value),
          email,
          onEmailChange: (e) => setEmail(e.target.value),
          password,
          onPasswordChange: (e) => setPassword(e.target.value),
          showPassword,
          onToggleShowPassword: toggleShowPassword,
          checkingUsername,
          usernameAvailable,
          prefilledEmail,
          otp,
          onOtpChange: handleOtpChange,
          otpSent,
          onPrimaryAction: otpSent ? handleOtpVerify : handleOtpSend,
          loading,
          agreed,
          onTermsToggle: setAgreed,
          onGoogleAuth: handleGoogleAuth,
        }}
      />
    </div>
  );
};

export default ReferralSignUp;
