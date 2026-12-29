import { useEffect } from "react";
import Cookies from "js-cookie";

const navigateToDash = (navigate) => {
  try {
    navigate("/dashboard");
  } catch (err) {
    console.error("Error navigating after cookie check:", err);
  }
};

/**
 * Mount controller for the Login page.
 *
 * useLoginMount(navigate, handleScrollTop)
 *   - On mount: smooth-scrolls to the top of the page.
 *   - If a saved user id cookie ("id") exists, the user is already
 *     logged in, so they are sent straight to the dashboard.
 */
export const useLoginMount = (navigate, handleScrollTop) => {
  useEffect(() => {
    handleScrollTop();
  }, []);

  useEffect(() => {
    if (!Cookies.get("id")) return;
    navigateToDash(navigate);
  }, [navigate]);

  return {};
};
