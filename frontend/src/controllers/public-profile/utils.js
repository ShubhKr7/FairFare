import { toast } from "react-hot-toast";

export const useProfileUtils = (deps) => {
  const { friendId } = deps;

  const handleCopy = (text) => {
    navigator.clipboard.writeText(text);
    toast.success("Copied to clipboard!", {
      duration: 2000,
      position: "top-center",
      style: {
        background: "#333",
        color: "#fff",
      },
    });
  };

  const handleShare = async () => {
    const profileLink = `https://fairfare-beta.vercel.app/public-profile/${friendId}`;
    const message = `Hey! 👋\n\nCheck out my FairFare profile:\n${profileLink}`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: "FairFare Profile",
          text: message,
        });
      } catch (err) {
        console.error("Error sharing:", err);
      }
    } else {
      try {
        await navigator.clipboard.writeText(profileLink);
        alert("Link copied!");
      } catch (err) {
        console.error("Error copying link:", err);
      }
    }
  };

  const handleScrollTop = () => {
    window.scrollTo({
      top: 0,
      left: 0,
      behavior: "smooth",
    });
  };

  return { handleCopy, handleShare, handleScrollTop };
};
