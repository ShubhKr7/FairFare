import { useEffect } from "react";
import api from "../../utils/api";

const API_BASE = import.meta.env.VITE_API_BASE_URL;

/**
 * Effect controller that polls for updated friend balances every 2s.
 *
 * usePollBalances(user, setFriends)
 */
export const usePollBalances = (user, setFriends) => {
  useEffect(() => {
    if (!user?._id) return;

    const fetchUpdatedBalances = async () => {
      try {
        const res = await api.post(
          `${API_BASE}/user/get-updated-friend-balances`,
          {
            userId: user._id,
          }
        );

        const updatedData = res.data;
        setFriends((prevFriends) =>
          prevFriends.map((friend) => {
            const updatedFriend = updatedData.find(
              (data) =>
                data?.friendId?.toString() === friend?.friend?._id?.toString()
            );

            if (!updatedFriend) return friend;

            return {
              ...friend,
              balance: updatedFriend.balance ?? friend.balance,
              friend: {
                ...friend.friend,
                username: updatedFriend.username ?? friend.friend.username,
                profilePhotoUrl:
                  updatedFriend.profilePhotoUrl ??
                  friend.friend.profilePhotoUrl,
              },
            };
          })
        );
      } catch (err) {
        console.error("Error fetching updated friend balances:", err);
      }
    };

    const interval = setInterval(fetchUpdatedBalances, 2000);
    return () => clearInterval(interval);
  }, [user?._id]);
};
