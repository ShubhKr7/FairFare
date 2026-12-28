import { useEffect } from "react";

const handleScrollTop = () => {
  window.scrollTo({
    top: 0,
    left: 0,
    behavior: "smooth",
  });
};

/**
 * Effect controller that scrolls to the top of the page on mount
 * (both the smooth variant and the instant one from the original page).
 *
 * useScrollEffects()
 */
export const useScrollEffects = () => {
  useEffect(() => {
    handleScrollTop();
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
  }, []);
};
