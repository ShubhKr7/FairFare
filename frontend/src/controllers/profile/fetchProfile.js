import { useCallback } from "react";
import { authFetch } from "../../utils/authFetch";

const API_BASE = import.meta.env.VITE_API_BASE_URL;

/**
 * Profile data fetching controller.
 *
 * useFetchProfile(api, userId, setUser, setProfile, setPreview, setUsername)
 *   - fetchProfile(): fetches user profile data from the API
 */
export const useFetchProfile = (userId, setUser, setProfile, setPreview, setUsername) => {
  const fetchProfile = useCallback(async () => {
    if (!userId) return;

    try {
      const response = await authFetch(`${API_BASE}/user/${userId}`);
      if (response.ok) {
        const data = await response.json();
        const fetchedUser = data.user;
        setUser(fetchedUser);
        setProfile(fetchedUser);
        if (fetchedUser.profilePhotoUrl) {
          setPreview(fetchedUser.profilePhotoUrl);
        }
        localStorage.setItem("user", JSON.stringify(fetchedUser));
        setUsername(fetchedUser.username || "");
      }
    } catch (err) {
      console.error("Error fetching user:", err);
    }
  }, [userId, setUser, setProfile, setPreview, setUsername]);

  return { fetchProfile };
};