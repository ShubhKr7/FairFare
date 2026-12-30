import { useNavigate } from "react-router-dom";
import { Helmet } from "react-helmet";

import { useSignupStates } from "../hooks/signup/useSignupStates";
import {
  useHandleScrollTop,
  useSignupMount,
  useUsernameCheck,
  useModalEffects,
  useHandleSummarize,
  useHandleOtpSend,
  useHandleOtpVerify,
  useHandleGoogleAuth,
} from "../controllers/signup";
import {
  AuroraBackground,
  BackButton,
  SignupCard,
  LegalModal,
} from "../components/signup";

/**
 * Sign Up page — wiring only.
 * All state lives in hooks/signup, all behaviour in controllers/signup,
 * all UI in components/signup.
 */
const SignUp = () => {
  const navigate = useNavigate();

  const {
    username,
    setUserName,
    email,
    setEmail,
    password,
    setPassword,
    showPassword,
    toggleShowPassword,
    otp,
    setOtp,
    otpSent,
    setOtpSent,
    otpGenerated,
    setOtpGenerated,
    loading,
    setLoading,
    agreed,
    setAgreed,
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
    termsContent,
    setTermsContent,
    privacyContent,
    setPrivacyContent,
    loadingDocs,
    setLoadingDocs,
    usernameAvailable,
    setUsernameAvailable,
    checkingUsername,
    setCheckingUsername,
  } = useSignupStates();

  const { handleScrollTop } = useHandleScrollTop();

  useSignupMount(handleScrollTop, setTermsContent, setPrivacyContent, setLoadingDocs);

  useUsernameCheck(username, setUsernameAvailable, setCheckingUsername);

  useModalEffects(activeModal, isSummarizing, setIsSummarizing, setShowSummary, setThinkingText);

  const { handleSummarize } = useHandleSummarize(
    setIsSummarizing,
    setShowSummary,
    setSummaryTemplateIndex
  );

  const { handleOtpSend } = useHandleOtpSend(
    email,
    username,
    password,
    agreed,
    usernameAvailable,
    checkingUsername,
    setLoading,
    setOtpSent,
    setOtpGenerated
  );

  const { handleOtpVerify } = useHandleOtpVerify(
    email,
    otp,
    otpGenerated,
    password,
    username,
    navigate
  );

  const { handleGoogleAuth } = useHandleGoogleAuth(navigate, setLoading);

  // The submit button switches between "send code" and "verify" depending
  // on the OTP flow state.
  const handleSubmit = () => (otpSent ? handleOtpVerify() : handleOtpSend());

  // Open/close helpers for the legal-documents modal.
  const openPrivacy = () => setActiveModal("privacy");
  const openTerms = () => setActiveModal("terms");
  const closeModal = () => setActiveModal(null);
  const exitSummary = () => setShowSummary(false);

  return (
    <div className="relative min-h-screen w-full bg-[#0a0a0a] overflow-hidden flex items-center justify-center selection:bg-indigo-500/30 selection:text-indigo-200">
      <Helmet>
        <title>FairFare | Sign Up</title>
        <meta
          name="description"
          content="Create a FairFare account to split bills and track shared expenses with friends"
        />
        <link rel="canonical" href="https://fairfare-beta.vercel.app/sign-up" />
      </Helmet>
      {/* --- BACKGROUND: The Digital Aurora --- */}
      <AuroraBackground />

      {/* --- NAVIGATION: Back Button --- */}
      <BackButton />

      {/* --- MAIN CARD: The Portal --- */}
      <SignupCard
        formProps={{
          username,
          setUserName,
          checkingUsername,
          usernameAvailable,
          email,
          setEmail,
          password,
          setPassword,
          showPassword,
          onToggleShowPassword: toggleShowPassword,
          agreed,
          setAgreed,
          onOpenPrivacy: openPrivacy,
          onOpenTerms: openTerms,
          otpSent,
          otp,
          setOtp,
          onSubmit: handleSubmit,
          loading,
          onGoogleAuth: handleGoogleAuth,
        }}
      />

      {/* --- LEGAL DOCUMENTS MODAL --- */}
      {activeModal && (
        <LegalModal
          activeModal={activeModal}
          isSummarizing={isSummarizing}
          showSummary={showSummary}
          summaryTemplateIndex={summaryTemplateIndex}
          thinkingText={thinkingText}
          loadingDocs={loadingDocs}
          privacyContent={privacyContent}
          termsContent={termsContent}
          onSummarize={handleSummarize}
          onExitSummary={exitSummary}
          onClose={closeModal}
        />
      )}
    </div>
  );
};

export default SignUp;
