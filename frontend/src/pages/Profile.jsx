import { useNavigate } from "react-router-dom";
import Cookies from "js-cookie";
import { Helmet } from "react-helmet";
import toast from "react-hot-toast";

import { useProfileStates } from "../hooks/profile/useProfileStates";

import {
  useFetchProfile,
  useValidateUsername,
  useUpdateProfile,
  useSignOut,
  useShareProfile,
  useValidation,
  useProfileEffects,
  useFormHandlers,
} from "../controllers/profile";

import {
  SignOutConfirmModal,
  AvatarSection,
  FormFields,
  BottomActions,
  HeaderSection,
  ProfileCard,
  BackgroundEffects,
} from "../components/profile";

const handleScrollTop = () => {
  window.scrollTo({
    top: 0,
    left: 0,
    behavior: "smooth",
  });
};

const Profile = () => {
  const navigate = useNavigate();
  const userId = Cookies.get("id");

  // --- STATE (all from custom hooks) ---
  const {
    useUserId: { userId: hookUserId, setUserId },
    useProfile: { profile, setProfile, username, setUsername },
    useUsernameValidation: {
      isUsernameAvailable,
      setIsUsernameAvailable,
      checkingUsername,
      setCheckingUsername,
      debouncedQuery,
      setDebouncedQuery,
      controllerRef,
    },
    useFileUpload: {
      file,
      setFile,
      preview,
      setPreview,
      uploading,
      setUploading,
      selectedAvatarPath,
      setSelectedAvatarPath,
      isHoveringPhoto,
      setIsHoveringPhoto,
    },
    useUpiError: { upiError, setUpiError },
    useSignOutConfirm: { showSignOutConfirm, setShowSignOutConfirm },
    useUser: { user, setUser },
  } = useProfileStates();

  // --- DATA FETCHING ---
  const { fetchProfile } = useFetchProfile(
    hookUserId || userId,
    setUser,
    setProfile,
    setPreview,
    setUsername
  );

  // --- CONTROLLERS ---
  const { handleSubmit } = useUpdateProfile(
    hookUserId || userId,
    profile,
    selectedAvatarPath,
    file,
    setUploading,
    setUser,
    setProfile,
    setPreview,
    setUsername,
    setSelectedAvatarPath,
    setFile,
    navigate
  );

  const { handleSignOut, handleSignOutConfirm: handleSignOutConfirmAction } = useSignOut(
    setShowSignOutConfirm,
    navigate
  );

  const { handleShareProfile } = useShareProfile(user);

  // --- VALIDATION CONTROLLER ---
  const {
    handleChange,
    handleGenderChange,
    validateUpi,
    handleFileChange,
    handleAvatarSelect,
  } = useValidation(
    profile,
    setProfile,
    setUsername,
    setUpiError,
    setFile,
    setSelectedAvatarPath,
    setPreview,
    file,
    selectedAvatarPath
  );

  // --- USERNAME VALIDATION (effect-based controller) ---
  useValidateUsername(
    debouncedQuery,
    hookUserId || userId,
    controllerRef,
    setIsUsernameAvailable,
    setCheckingUsername
  );

  // --- EFFECTS CONTROLLER ---
  useProfileEffects(username, fetchProfile, setDebouncedQuery, handleScrollTop);

  // --- FORM HANDLERS CONTROLLER ---
  const { handleFormSubmit, handleSignOutConfirm } = useFormHandlers(
    handleSubmit,
    handleSignOutConfirmAction
  );

  // --- JSX ---
  return (
    <div className="relative bg-zinc-950 flex items-center justify-center min-h-screen overflow-hidden p-2 font-sans selection:bg-indigo-500/30 text-zinc-100">
      <Helmet>
        <title>FairFare | Profile</title>
        <meta name="description" content="View and edit your FairFare profile and account settings" />
        <link rel="canonical" href="https://fairfare-beta.vercel.app/profile" />
      </Helmet>
      <BackgroundEffects />

      {/* --- HEADER SECTION (Back/Share or Warning) --- */}
      <HeaderSection
        user={user}
        navigate={navigate}
        handleShareProfile={handleShareProfile}
      />

      {/* --- MAIN CARD --- */}
      <ProfileCard children={profile.username || "User Profile"}>
        <div className="px-6 sm:px-10 pb-8">
          {/* --- AVATAR SECTION --- */}
          <AvatarSection
            preview={preview}
            isHoveringPhoto={isHoveringPhoto}
            setIsHoveringPhoto={setIsHoveringPhoto}
            handleFileChange={handleFileChange}
            handleAvatarSelect={handleAvatarSelect}
            profile={profile}
            handleGenderChange={handleGenderChange}
            uploading={uploading}
          />

          {/* --- FORM FIELDS --- */}
          <FormFields
            profile={profile}
            username={username}
            isUsernameAvailable={isUsernameAvailable}
            checkingUsername={checkingUsername}
            upiError={upiError}
            handleChange={handleChange}
            handleGenderChange={handleGenderChange}
            validateUpi={validateUpi}
            onSubmit={handleFormSubmit}
          />

          {/* --- BOTTOM ACTIONS --- */}
          <BottomActions
            profile={profile}
            upiError={upiError}
            uploading={uploading}
            isUsernameAvailable={isUsernameAvailable}
            checkingUsername={checkingUsername}
            handleSubmit={handleFormSubmit}
            handleSignOutConfirm={() => setShowSignOutConfirm(true)}
            navigate={navigate}
          />
        </div>
      </ProfileCard>

      {/* --- SIGN OUT CONFIRM MODAL --- */}
      <SignOutConfirmModal
        showSignOutConfirm={showSignOutConfirm}
        setShowSignOutConfirm={setShowSignOutConfirm}
        handleSignOutConfirm={handleSignOutConfirm}
      />
    </div>
  );
};

export default Profile;