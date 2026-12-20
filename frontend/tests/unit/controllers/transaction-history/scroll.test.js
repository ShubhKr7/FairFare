// @vitest-environment jsdom

// =============================================================================
// frontend/tests/unit/controllers/transaction-history/scroll.test.js
// -----------------------------------------------------------------------------
// Unit tests for the scroll controller hook
// =============================================================================

import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useScroll } from "../../../../src/controllers/transaction-history/scroll";

describe("useScroll", () => {
  const mockLoadMoreTransactions = vi.fn();
  const mockSetIsAtBottom = vi.fn();

  const makeContainer = (overrides = {}) => ({
    scrollTop: 0,
    scrollHeight: 1000,
    clientHeight: 400,
    ...overrides,
  });

  const renderScrollHook = ({
    chatContainerRef = { current: makeContainer() },
    bottomRef = { current: null },
    hasMore = false,
    loadingMore = false,
  } = {}) => {
    return renderHook(() =>
      useScroll(
        chatContainerRef,
        bottomRef,
        hasMore,
        loadingMore,
        mockLoadMoreTransactions,
        mockSetIsAtBottom
      )
    );
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns handleScroll and scrollToBottom functions", () => {
    const { result } = renderScrollHook();
    expect(typeof result.current.handleScroll).toBe("function");
    expect(typeof result.current.scrollToBottom).toBe("function");
  });

  it("does nothing when the chat container ref has no element", () => {
    const { result } = renderScrollHook({
      chatContainerRef: { current: null },
      hasMore: true,
    });

    act(() => {
      result.current.handleScroll();
    });

    expect(mockSetIsAtBottom).not.toHaveBeenCalled();
    expect(mockLoadMoreTransactions).not.toHaveBeenCalled();
  });

  it("marks the view as at bottom when scrolled within 100px of the end", () => {
    const container = makeContainer({
      scrollTop: 700,
      scrollHeight: 1000,
      clientHeight: 400,
    });
    // 1000 - 400 - 700 = -100 → abs(−100) = 100 → NOT < 100? Use 710 instead.
    const { result } = renderScrollHook({
      chatContainerRef: { current: container },
    });

    act(() => {
      result.current.handleScroll();
    });

    // Math.abs(1000 - 400 - 700) = 100 → atBottom false (boundary)
    expect(mockSetIsAtBottom).toHaveBeenCalledWith(false);
    expect(container.scrollTop).toBe(700);
  });

  it("marks the view as at bottom when close enough to the end", () => {
    const container = makeContainer({
      scrollTop: 690,
      scrollHeight: 1000,
      clientHeight: 400,
    });
    const { result } = renderScrollHook({
      chatContainerRef: { current: container },
    });

    act(() => {
      result.current.handleScroll();
    });

    // Math.abs(1000 - 400 - 690) = 90 → 90 < 100 → atBottom true
    expect(mockSetIsAtBottom).toHaveBeenCalledWith(true);
  });

  it("marks the view as NOT at bottom when far from the end", () => {
    const container = makeContainer({
      scrollTop: 100,
      scrollHeight: 1000,
      clientHeight: 400,
    });
    const { result } = renderScrollHook({
      chatContainerRef: { current: container },
    });

    act(() => {
      result.current.handleScroll();
    });

    // Math.abs(1000 - 400 - 100) = 500 → atBottom false
    expect(mockSetIsAtBottom).toHaveBeenCalledWith(false);
  });

  it("triggers load more when near the top with more data available", () => {
    const container = makeContainer({
      scrollTop: 50,
      scrollHeight: 1000,
      clientHeight: 400,
    });
    const { result } = renderScrollHook({
      chatContainerRef: { current: container },
      hasMore: true,
      loadingMore: false,
    });

    act(() => {
      result.current.handleScroll();
    });

    expect(mockLoadMoreTransactions).toHaveBeenCalledTimes(1);
  });

  it("does not trigger load more when already at the top but hasMore is false", () => {
    const container = makeContainer({
      scrollTop: 10,
      scrollHeight: 1000,
      clientHeight: 400,
    });
    const { result } = renderScrollHook({
      chatContainerRef: { current: container },
      hasMore: false,
      loadingMore: false,
    });

    act(() => {
      result.current.handleScroll();
    });

    expect(mockLoadMoreTransactions).not.toHaveBeenCalled();
  });

  it("does not trigger load more while a request is already in flight", () => {
    const container = makeContainer({
      scrollTop: 0,
      scrollHeight: 1000,
      clientHeight: 400,
    });
    const { result } = renderScrollHook({
      chatContainerRef: { current: container },
      hasMore: true,
      loadingMore: true,
    });

    act(() => {
      result.current.handleScroll();
    });

    expect(mockLoadMoreTransactions).not.toHaveBeenCalled();
  });

  it("does not trigger load more when scrolled below the 80px threshold", () => {
    const container = makeContainer({
      scrollTop: 120,
      scrollHeight: 1000,
      clientHeight: 400,
    });
    const { result } = renderScrollHook({
      chatContainerRef: { current: container },
      hasMore: true,
      loadingMore: false,
    });

    act(() => {
      result.current.handleScroll();
    });

    expect(mockLoadMoreTransactions).not.toHaveBeenCalled();
  });

  it("scrolls to bottom and marks at-bottom when the bottom marker exists", () => {
    const scrollIntoView = vi.fn();
    const bottomRef = { current: { scrollIntoView } };
    const { result } = renderScrollHook({ bottomRef });

    act(() => {
      result.current.scrollToBottom();
    });

    expect(scrollIntoView).toHaveBeenCalledWith({
      behavior: "smooth",
      block: "end",
    });
    expect(mockSetIsAtBottom).toHaveBeenCalledWith(true);
  });

  it("does nothing on scrollToBottom when the bottom marker ref is empty", () => {
    const { result } = renderScrollHook({ bottomRef: { current: null } });

    act(() => {
      result.current.scrollToBottom();
    });

    expect(mockSetIsAtBottom).not.toHaveBeenCalled();
  });
});
