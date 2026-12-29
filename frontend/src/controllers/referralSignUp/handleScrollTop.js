import { useCallback } from "react";

/**
 * Scroll-to-top controller for the ReferralSignUp page.
 *
 * useHandleScrollTop()
 *   - handleScrollTop(): smooth-scrolls the window to the top.
 */
export const useHandleScrollTop = () => {
  const handleScrollTop = useCallback(() => {
    window.scrollTo({
      top: 0,
      left: 0,
      behavior: "smooth",
    });
  }, []);

  return { handleScrollTop };
};
