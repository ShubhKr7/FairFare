import { useCallback } from "react";

/**
 * Scroll controller for the PersonalExpense page.
 *
 * useScroll(chatContainerRef, bottomRef, hasMore, loadingMore,
 *          loadMoreTransactions, setIsAtBottom)
 *   - handleScroll(): tracks whether the chat container is at the bottom
 *     (drives the scroll-to-bottom FAB) and triggers load-more pagination
 *     when scrolled near the top. Wired up as the `onScroll` prop on the
 *     chat container.
 *   - scrollToBottom(): smooth-scrolls to the bottom marker and marks the
 *     view as at-bottom.
 *
 * No listeners are attached here; the page-level effects controller wires
 * up the native scroll listener.
 */

export const useScroll = (
  chatContainerRef,
  bottomRef,
  hasMore,
  loadingMore,
  loadMoreTransactions,
  setIsAtBottom
) => {
  const handleScroll = useCallback(() => {
    const el = chatContainerRef.current;
    if (!el) return;

    const { scrollTop, scrollHeight, clientHeight } = el;
    const atBottom = Math.abs(scrollHeight - clientHeight - scrollTop) < 100;

    setIsAtBottom(atBottom);

    // Load more if at top
    if (scrollTop < 80 && hasMore && !loadingMore) {
      loadMoreTransactions();
    }
  }, [chatContainerRef, hasMore, loadingMore, loadMoreTransactions, setIsAtBottom]);

  const scrollToBottom = useCallback(() => {
    if (bottomRef.current) {
      bottomRef.current.scrollIntoView({ behavior: "smooth", block: "end" });
      setIsAtBottom(true);
    }
  }, [bottomRef, setIsAtBottom]);

  return { handleScroll, scrollToBottom };
};
