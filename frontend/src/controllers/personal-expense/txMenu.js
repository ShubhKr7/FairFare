import { useCallback, useEffect } from "react";

/**
 * Transaction menu controller.
 *
 * useTxMenu(chatContainerRef, openMenuTxId, setOpenMenuTxId, menuOpenUp,
 *           setMenuOpenUp, menuOpenLeft, setMenuOpenLeft)
 *   - openTxMenu(e, tx): toggles the expense action menu, computing whether
 *     it should open upward or downward (based on the scroll container's
 *     visible bounds) and which horizontal side it should hug.
 *   - closeTxMenu(): closes the menu.
 *   - Also registers a document click-outside listener while a menu is open.
 *
 * The menu state lives on the page (shared with the JSX that renders the
 * menu), so it is passed in as params.
 */

export const useTxMenu = (
  chatContainerRef,
  openMenuTxId,
  setOpenMenuTxId,
  menuOpenUp,
  setMenuOpenUp,
  menuOpenLeft,
  setMenuOpenLeft
) => {
  const closeTxMenu = useCallback(() => {
    setOpenMenuTxId(null);
    setMenuOpenUp(false);
    setMenuOpenLeft(false);
  }, [setOpenMenuTxId, setMenuOpenUp, setMenuOpenLeft]);

  const openTxMenu = useCallback(
    (e, tx) => {
      e.stopPropagation();
      // If the same menu is already open, close it
      if (openMenuTxId === tx._id) {
        closeTxMenu();
        return;
      }

      const rect = e.currentTarget.getBoundingClientRect();
      const MENU_H = 190; // header + 3 items, generous
      // The menu lives inside the scroll container (overflow-y-auto), which
      // clips absolute children — so the effective bottom boundary is the
      // container's visible bottom, not the viewport's. Compare against that
      // instead of window.innerHeight or document.documentElement so the last
      // expense near the bottom always expands upward and never hides behind
      // the amount/notes input.
      const containerRect = chatContainerRef.current
        ? chatContainerRef.current.getBoundingClientRect()
        : null;
      const bottomLimit = containerRect ? containerRect.bottom : window.innerHeight;
      const topLimit = containerRect ? containerRect.top : 0;
      const openUp = rect.bottom + MENU_H > bottomLimit && rect.top - MENU_H >= topLimit;
      // Keep the menu inside the visible frame: prefer opening to the left
      // (away from the right-aligned card) unless the button is too close to
      // the left edge, in which case it must open to the right.
      const MENU_W = 192; // w-48
      const fitsLeft = rect.right - MENU_W >= 8;

      setOpenMenuTxId(tx._id);
      setMenuOpenUp(openUp);
      setMenuOpenLeft(!fitsLeft);
    },
    [openMenuTxId, setOpenMenuTxId, setMenuOpenUp, setMenuOpenLeft, chatContainerRef, closeTxMenu]
  );

  // Close menu on outside click
  useEffect(() => {
    if (!openMenuTxId) return;
    const handleClickOutside = () => closeTxMenu();
    document.addEventListener("click", handleClickOutside);
    return () => document.removeEventListener("click", handleClickOutside);
  }, [openMenuTxId, closeTxMenu]);

  return { openTxMenu, closeTxMenu };
};
