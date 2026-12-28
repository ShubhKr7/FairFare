import { useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";

import { usePublicProfileStates } from "../hooks/public-profile/usePublicProfileStates";
import {
  useFetchUser,
  useProfileActions,
  useProfileUtils,
} from "../controllers/public-profile";
import {
  LoadingState,
  ErrorState,
  ProfileView,
} from "../components/public-profile";

const PublicProfile = () => {
  const navigate = useNavigate();
  const { userId } = useParams();

  const {
    loading,
    setLoading,
    email,
    setEmail,
    username,
    setUsername,
    profilePhotoUrl,
    setProfilePhotoUrl,
    isFriend,
    setIsFriend,
    requestSent,
    setRequestSent,
    hasError,
    setHasError,
    friendId,
    setFriendId,
    showPhoto,
    setShowPhoto,
    currentUserId,
    fromTransactions,
  } = usePublicProfileStates();

  const { handleCopy, handleShare, handleScrollTop } = useProfileUtils({
    friendId,
  });

  const { fetchUser } = useFetchUser({
    userId,
    currentUserId,
    setLoading,
    setFriendId,
    setEmail,
    setUsername,
    setProfilePhotoUrl,
    setHasError,
    setIsFriend,
    setRequestSent,
  });

  const { handleTopRightClick } = useProfileActions({
    currentUserId,
    userId,
    username,
    email,
    isFriend,
    setIsFriend,
    requestSent,
    setRequestSent,
    navigate,
  });

  useEffect(() => {
    handleScrollTop();
  }, []);

  useEffect(() => {
    if (userId) fetchUser();
  }, [userId, currentUserId]);

  if (loading) {
    return <LoadingState />;
  }

  if (hasError) {
    return <ErrorState onReturnClick={() => navigate("/dash")} />;
  }

  return (
    <ProfileView
      onBackClick={() => navigate(-1)}
      onShareClick={handleShare}
      profilePhotoUrl={profilePhotoUrl}
      username={username}
      email={email}
      onShowPhotoToggle={setShowPhoto}
      onCopy={handleCopy}
      currentUserId={currentUserId}
      userId={userId}
      isFriend={isFriend}
      requestSent={requestSent}
      onPrimaryAction={handleTopRightClick}
      fromTransactions={fromTransactions}
      showPhoto={showPhoto}
      onClosePhoto={() => setShowPhoto(false)}
    />
  );
};

export default PublicProfile;
