import { useEffect } from "react";

/**
 * Effects controller for the PersonalExpense page.
 *
 * usePersonalExpenseEffects(fetchData, transactions, txLoading,
 *                           chatContainerRef, handleScroll, scrollToBottom,
 *                           handleScrollTop)
 *   - Scrolls to top on mount.
 *   - Fetches the ledger on mount.
 *   - After a load (txLoading flips), scrolls to the bottom and re-evaluates
 *     the scroll position.
 *   - Attaches the native scroll listener on the chat container.
 */
export const usePersonalExpenseEffects = (
  fetchData,
  transactions,
  txLoading,
  chatContainerRef,
  handleScroll,
  scrollToBottom,
  handleScrollTop
) => {
  // Mount effect - scroll to top
  useEffect(() => {
    handleScrollTop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Fetch the ledger on mount
  useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Refresh silently when the connection returns (e.g. the page was opened
  // offline and was showing the cached copy)
  useEffect(() => {
    const handleOnline = () => fetchData(true);
    window.addEventListener("online", handleOnline);
    return () => window.removeEventListener("online", handleOnline);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // After transactions are loaded, jump to the newest entry
  useEffect(() => {
    if (!transactions || transactions.length === 0) return;
    requestAnimationFrame(() => {
      scrollToBottom();
      handleScroll();
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [txLoading]);

  // Attach native scroll listener on the chat container
  useEffect(() => {
    handleScroll();
    const el = chatContainerRef.current;
    if (!el) return;
    el.addEventListener("scroll", handleScroll);
    return () => el.removeEventListener("scroll", handleScroll);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
};
