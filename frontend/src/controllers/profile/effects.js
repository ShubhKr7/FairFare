import { useEffect, useCallback } from "react";

/**
 * Effects controller for Profile page.
 *
 * useProfileEffects(username, fetchProfile, setDebouncedQuery, handleScrollTop)
 *   - Sets up debounced username validation
 *   - Handles scroll to top on mount
 *   - Fetches profile on mount
 */
export const useProfileEffects = (
  username,
  fetchProfile,
  setDebouncedQuery,
  handleScrollTop
) => {
  // Debounce the username value
  const setupDebounce = useCallback(() => {
    const t = setTimeout(() => {
      setDebouncedQuery(username.trim());
    }, 300);
    return () => clearTimeout(t);
  }, [username, setDebouncedQuery]);

  useEffect(setupDebounce, [setupDebounce]);

  // Mount effect - scroll to top
  useEffect(() => {
    handleScrollTop();
  }, [handleScrollTop]);

  // Fetch profile on mount
  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);
};

/**
 * Form submission handler wrapper.
 * Returns handlers for form submit and sign out confirm.
 */
export const useFormHandlers = (handleSubmit, handleSignOutConfirmAction) => {
  const handleFormSubmit = useCallback(async (e) => {
    const result = await handleSubmit(e);
    if (result?.error) {
      return { error: result.error };
    }
    return { ok: result?.ok };
  }, [handleSubmit]);

  const handleSignOutConfirm = useCallback(async () => {
    const result = await handleSignOutConfirmAction();
    if (result?.error) {
      return { error: result.error };
    }
    return { ok: result?.ok };
  }, [handleSignOutConfirmAction]);

  return { handleFormSubmit, handleSignOutConfirm };
};