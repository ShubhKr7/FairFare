import Swal from "sweetalert2";
import api from "../../utils/api";

const API_BASE = import.meta.env.VITE_API_BASE_URL;

export const useProfileActions = (deps) => {
  const {
    currentUserId,
    userId,
    username,
    email,
    isFriend,
    setIsFriend,
    requestSent,
    setRequestSent,
    navigate,
  } = deps;

  const handleTopRightClick = async () => {
    if (!currentUserId) {
      const currentPath = window.location.pathname;
      navigate(`/log-in?redirect=${encodeURIComponent(currentPath)}`);
      return;
    }

    if (requestSent) return;

    if (!isFriend) {
      // Add Friend Confirmation
      const result = await Swal.fire({
        title: `Add ${username || "this user"} as a friend?`,
        text: "They’ll be able to share and split expenses with you.",
        icon: "question",
        showCancelButton: true,
        confirmButtonText: "Yes, send request",
        cancelButtonText: "Cancel",
        background: "#0b0b0b",
        color: "#fff",
        confirmButtonColor: "#128b5fff",
        cancelButtonColor: "#555",
        customClass: {
          popup: "rounded-2xl shadow-lg backdrop-blur-md border border-white/10",
        },
      });

      if (!result.isConfirmed) return;

      try {
        const response = await api.post(`${API_BASE}/user/friend-requests/send`, {
          fromUserId: currentUserId,
          toEmail: [email],
        });

        if (response.status === 200) {
          setRequestSent(true);
          Swal.fire({
            title: "Request Sent!",
            text: `A friend request has been sent to ${username}.`,
            icon: "success",
            background: "#0b0b0b",
            color: "#fff",
            confirmButtonColor: "#128b5fff",
            customClass: {
              popup: "rounded-2xl shadow-lg backdrop-blur-md border border-white/10",
            },
          });
        }
      } catch (error) {
        Swal.fire({
          title: "Failed!",
          text: "Something went wrong while adding friend.",
          icon: "error",
          background: "#0b0b0b",
          color: "#fff",
          confirmButtonColor: "#ff4b4b",
        });
        console.error("Add friend failed:", error);
      }
    } else {
      // Remove Friend Confirmation
      const result = await Swal.fire({
        title: `Remove ${username || "this user"}?`,
        text: "You will no longer be friends or share expenses.",
        icon: "warning",
        showCancelButton: true,
        confirmButtonText: "Yes, remove friend",
        cancelButtonText: "Cancel",
        background: "#0b0b0b",
        color: "#fff",
        confirmButtonColor: "#ff4b4b",
        cancelButtonColor: "#555",
        customClass: {
          popup: "rounded-2xl shadow-lg backdrop-blur-md border border-white/10",
        },
      });

      if (!result.isConfirmed) return;

      try {
        const res = await api.post(`${API_BASE}/user/remove-friend`, {
          friendId: userId,
          userId: currentUserId,
        });
        if (res.status === 200) {
          setIsFriend(false);
          Swal.fire({
            title: "Removed!",
            text: `${username} has been removed from your friends.`,
            icon: "success",
            background: "#0b0b0b",
            color: "#fff",
            confirmButtonColor: "#00f5ff",
            customClass: {
              popup: "rounded-2xl shadow-lg backdrop-blur-md border border-white/10",
            },
          });
        }
      } catch (error) {
        // Extract error message from backend response
        const errorMessage =
          error.response?.data?.message ||
          "Could not remove friend. Please try again.";
        const balance = error.response?.data?.balance;

        Swal.fire({
          title: "Failed!",
          text:
            errorMessage +
            (balance !== undefined
              ? ` Current balance: ₹${Math.abs(balance).toFixed(2)}`
              : ""),
          icon: "error",
          background: "#0b0b0b",
          color: "#fff",
          confirmButtonColor: "#ff4b4b",
          customClass: {
            popup: "rounded-2xl shadow-lg backdrop-blur-md border border-white/10",
          },
        });
        console.error("Failed to unfriend:", error);
      }
    }
  };

  return { handleTopRightClick };
};
