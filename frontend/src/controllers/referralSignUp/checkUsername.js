import { useEffect } from "react";
import api from "../../utils/api";

/**
 * Debounced real-time username availability check for the ReferralSignUp page.
 *
 * useCheckUsername(username, setUsernameAvailable, setCheckingUsername)
 *   - Debounces 500ms after the username stops changing, then queries
 *     `/user/check-username/:username` and reports availability.
 */
export const useCheckUsername = (
  username,
  setUsernameAvailable,
  setCheckingUsername
) => {
  useEffect(() => {
    if (!username) {
      setUsernameAvailable(null);
      setCheckingUsername(false);
      return;
    }

    if (username.length < 3) {
      setUsernameAvailable(null);
      setCheckingUsername(false);
      return;
    }

    const delayDebounceFn = setTimeout(async () => {
      setCheckingUsername(true);
      try {
        const response = await api.get(
          `/user/check-username/${encodeURIComponent(username)}`
        );
        setUsernameAvailable(response.data.available);
      } catch (error) {
        console.error("Error checking username availability:", error);
        setUsernameAvailable(null);
      } finally {
        setCheckingUsername(false);
      }
    }, 500);

    return () => clearTimeout(delayDebounceFn);
  }, [username, setUsernameAvailable, setCheckingUsername]);

  return {};
};
