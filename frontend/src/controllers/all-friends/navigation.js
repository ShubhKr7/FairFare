/**
 * Navigation controller for the AllFriends page.
 *
 * useNavigation(navigate, location) -> { handleBack }
 */
export const useNavigation = (navigate, location) => {
  const handleBack = () => {
    // Always prefer actual browser history if there is one
    if (window.history.length > 1) {
      navigate("/dashboard");
      return;
    }

    // If no browser history, do a replace to avoid pushing duplicate entries
    const from = location.state?.from;
    if (from) {
      navigate(from, { replace: true });
    } else {
      navigate("/dashboard", { replace: true });
    }
  };

  return { handleBack };
};
