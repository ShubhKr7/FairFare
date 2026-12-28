import api from "../../utils/api";
import toast from "react-hot-toast";

const API_BASE = import.meta.env.VITE_API_BASE_URL;

/**
 * Controller for removing a friend from the list, keeping the local
 * user copy + localStorage in sync, and surfacing toasts.
 *
 * useDeleteFriend(user, setUser, setFriends)
 */
export const useDeleteFriend = (user, setUser, setFriends) => {
  const handleDeleteFriend = async (friendIdToDelete) => {
    try {
      const res = await api.post(`${API_BASE}/user/remove-friend`, {
        data: {
          userId: user?._id,
          friendId: friendIdToDelete,
        },
      });

      if (res.status === 200) {
        setFriends((prev) =>
          prev.filter((f) => f.friend?._id !== friendIdToDelete)
        );

        const updatedUser = {
          ...user,
          friends: user.friends.filter(
            (f) => f.friend?._id !== friendIdToDelete
          ),
        };

        setUser(updatedUser);
        localStorage.setItem("user", JSON.stringify(updatedUser));

        toast.success("Friend removed successfully!");
      }
    } catch (error) {
      console.error("Failed to delete friend:", error);
      // Extract error message from backend response
      const errorMessage =
        error.response?.data?.message || "Could not delete friend. Try again.";
      const balance = error.response?.data?.balance;

      // Show balance info if available
      if (balance !== undefined) {
        toast.error(
          `${errorMessage} Current balance: ₹${Math.abs(balance).toFixed(2)}`
        );
      } else {
        toast.error(errorMessage);
      }
    }
  };

  return { handleDeleteFriend };
};
