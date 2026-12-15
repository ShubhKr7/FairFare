import { useCallback, useEffect } from "react";

/**
 * Transaction menu controller.
 *
 * useTxMenu(chatContainerRef, openMenuTxId, setOpenMenuTxId, menuOpenUp,
 *           setMenuOpenUp)
 *   - openTxMenu(e, tx): toggles the expense action menu, computing whether
 *     it should open upward or downward based on the container bounds.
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
  setMenuOpenUp
) => {
  const openTxMenu = useCallback(
    (e, tx) => {
      e.stopPropagation();
      // If the same menu is already open, close it
      if (openMenuTxId === tx._id) {
        setOpenMenuTxId(null);
        setMenuOpenUp(false);
        return;
      }

      // Determine if menu should open up or down based on available space
      const rect = e.currentTarget.getBoundingClientRect();
      const MENU_H = 190; // Approximate height of the menu

      const containerRect = chatContainerRef.current
        ? chatContainerRef.current.getBoundingClientRect()
        : null;
      const bottomLimit = containerRect ? containerRect.bottom : window.innerHeight;
      const topLimit = containerRect ? containerRect.top : 0;

      const openUp =
        rect.bottom + MENU_H > bottomLimit && rect.top - MENU_H >= topLimit;

      setOpenMenuTxId(tx._id);
      setMenuOpenUp(openUp);
    },
    [openMenuTxId, setOpenMenuTxId, setMenuOpenUp, chatContainerRef]
  );

  const closeTxMenu = useCallback(() => {
    setOpenMenuTxId(null);
    setMenuOpenUp(false);
  }, [setOpenMenuTxId, setMenuOpenUp]);

  // Close menu on outside click
  useEffect(() => {
    if (!openMenuTxId) return;
    const handleClickOutside = () => {
      closeTxMenu();
    };
    document.addEventListener("click", handleClickOutside);
    return () => document.removeEventListener("click", handleClickOutside);
  }, [openMenuTxId, closeTxMenu]);

  return { openTxMenu, closeTxMenu };
};
