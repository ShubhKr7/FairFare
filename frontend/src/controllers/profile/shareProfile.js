import { useCallback } from "react";
import Cookies from "js-cookie";

/**
 * Share profile controller.
 *
 * useShareProfile(user)
 *   - handleShareProfile(): shares the profile link
 */
const buildShareMessage = (userId, username) => {
  const profileLink = `https://fairfare-beta.vercel.app/public-profile/${userId}`;
  return `Hey! 👋

Check out my FairFare profile:

🔗 Add me as a friend using this link:
${profileLink}

📧 Or use my email to add me manually:
https://fairfare-beta.vercel.app/add-friend

Username:
${username}

Let's split and share smarter with FairFare! 💸`;
};

const copyToClipboard = async (text) => {
  try {
    await navigator.clipboard.writeText(text);
    alert("Link copied to clipboard!");
    return { ok: true };
  } catch (err) {
    // Fallback for older browsers
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "absolute";
    textarea.style.left = "-9999px";
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand("copy");
    document.body.removeChild(textarea);
    alert("Link copied to clipboard!");
    return { ok: true };
  }
};

const shareNative = async (title, text) => {
  try {
    await navigator.share({ title, text });
    return { ok: true };
  } catch (error) {
    console.error("Sharing failed:", error);
    return { ok: false, error: "Sharing failed" };
  }
};

export const useShareProfile = (user) => {
  const handleShareProfile = useCallback(async () => {
    const userId = Cookies.get("id");
    const profileLink = `https://fairfare-beta.vercel.app/public-profile/${userId}`;
    const message = buildShareMessage(userId, user?.username);
    const title = "Check out my FairFare profile!";

    if (navigator.share) {
      return shareNative(title, message);
    }
    return copyToClipboard(profileLink);
  }, [user]);

  return { handleShareProfile };
};