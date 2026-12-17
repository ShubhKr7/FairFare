import { useCallback, useEffect } from "react";
import api from "../../utils/api";

const API_BASE = import.meta.env.VITE_API_BASE_URL;

/**
 * Username validation controller.
 *
 * useValidateUsername(debouncedQuery, userId, controllerRef, setIsUsernameAvailable, setCheckingUsername)
 *   - Sets up debounced username availability checking
 *   - Returns nothing (effect-based)
 */
export const useValidateUsername = (
  debouncedQuery,
  userId,
  controllerRef,
  setIsUsernameAvailable,
  setCheckingUsername
) => {
  useEffect(() => {
    if (!debouncedQuery) {
      setIsUsernameAvailable(true);
      if (controllerRef.current) {
        controllerRef.current.abort();
        controllerRef.current = null;
      }
      return;
    }

    if (controllerRef.current) {
      controllerRef.current.abort();
    }
    const controller = new AbortController();
    controllerRef.current = controller;

    const fetchSuggestions = async () => {
      setCheckingUsername(true);

      try {
        const url = `${API_BASE}/user/search?username=${encodeURIComponent(debouncedQuery)}`;
        const res = await api.get(url, { signal: controller.signal });
        const users = res.data?.users ?? res.data ?? [];

        // Check if current username is already taken
        const usernameTaken = users.some(
          (u) => u.username === debouncedQuery && u._id !== userId
        );
        setIsUsernameAvailable(!usernameTaken);
      } catch (err) {
        if (!err.isAxiosError && err.name !== "CanceledError") {
          console.error("Error fetching suggestions:", err);
        }
        setIsUsernameAvailable(true); // default to true on error
      } finally {
        setCheckingUsername(false);
      }
    };

    fetchSuggestions();

    return () => {
      controller.abort();
      controllerRef.current = null;
    };
  }, [debouncedQuery, userId, setIsUsernameAvailable, setCheckingUsername, controllerRef]);
};