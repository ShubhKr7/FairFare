import api from "../../utils/api";

const API_BASE = import.meta.env.VITE_API_BASE_URL;

export const useFetchUser = (deps) => {
  const {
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
  } = deps;

  const fetchUser = async () => {
    try {
      setLoading(true);
      // Use the public endpoint — no auth required
      const res = await api.get(`${API_BASE}/user/public/${userId}`);

      if (res.status === 200) {
        setFriendId(res?.data?.user?._id);
        setEmail(res.data.user.email);
        setUsername(res.data.user.username);
        setProfilePhotoUrl(res.data.user.profilePhotoUrl);
        setHasError(false); // reset if previously true

        if (currentUserId === userId) {
          setIsFriend(true);
        } else if (currentUserId && currentUserId !== userId) {
          res.data.user.friends.forEach((friend) => {
            if (friend?.friend?._id === currentUserId) {
              setIsFriend(true);
            }
          });

          // Check if a friend request is already pending
          try {
            const reqRes = await api.get(
              `${API_BASE}/user/friend-request-status/${currentUserId}/${res.data.user._id}`
            );
            if (reqRes.data?.pending) setRequestSent(true);
          } catch (e) {
            // ignore — just won't show "Request Sent"
          }
        }
      } else {
        setHasError(true);
      }
      setLoading(false);
    } catch (error) {
      setLoading(false);
      setHasError(true);
      console.error("Failed to fetch user:", error);
    }
  };

  return { fetchUser };
};
