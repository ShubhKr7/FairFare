import { useEffect } from "react";
import axios from "axios";

const API_BASE = import.meta.env.VITE_API_BASE_URL;

/**
 * Debounced real-time username availability check for the Sign Up page.
 *
 * useUsernameCheck(username, setUsernameAvailable, setCheckingUsername)
 *   - When `username` reaches 3+ characters, waits 500 ms then calls
 *     `${API_BASE}/user/check-username/:username` and reports availability.
 *   - Clears both flags whenever the username is empty or too short.
 */
export const useUsernameCheck = (
  username,
  setUsernameAvailable,
  setCheckingUsername
) => {
  useEffect(() => {
    if (!username || username.length < 3) {
      setUsernameAvailable(null);
      setCheckingUsername(false);
      return;
    }

    const delayDebounceFn = setTimeout(async () => {
      setCheckingUsername(true);
      try {
        const response = await axios.get(
          `${API_BASE}/user/check-username/${encodeURIComponent(username)}`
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
};
