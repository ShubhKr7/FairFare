import { useState } from "react";
import Cookies from "js-cookie";
import { useLocation } from "react-router-dom";

export const usePublicProfileStates = () => {
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [profilePhotoUrl, setProfilePhotoUrl] = useState(null);
  const [isFriend, setIsFriend] = useState(false);
  const [requestSent, setRequestSent] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [friendId, setFriendId] = useState(null);
  const [showPhoto, setShowPhoto] = useState(false);

  const location = useLocation();
  const currentUserId = Cookies.get("id");
  const fromTransactions =
    new URLSearchParams(location.search).get("from") === "transactions";

  return {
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
  };
};
