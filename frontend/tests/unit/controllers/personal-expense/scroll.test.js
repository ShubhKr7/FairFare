// @vitest-environment jsdom

import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useScroll } from "../../../../src/controllers/personal-expense/scroll";

describe("useScroll controller", () => {
  const loadMoreTransactions = vi.fn();
  const setIsAtBottom = vi.fn();
  const bottomRef = { current: { scrollIntoView: vi.fn() } };

  const makeContainer = (overrides = {}) => ({
    scrollTop: 0,
    scrollHeight: 1000,
    clientHeight: 400,
    ...overrides,
  });

  const renderScrollHook = ({
    chatContainerRef = { current: makeContainer() },
    hasMore = false,
    loadingMore = false,
  } = {}) => {
    return renderHook(() =>
      useScroll(
        chatContainerRef,
        bottomRef,
        hasMore,
        loadingMore,
        loadMoreTransactions,
        setIsAtBottom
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

  it("does nothing when chatContainerRef has no current element", () => {
    const { result } = renderScrollHook({ chatContainerRef: { current: null }, hasMore: true });
    act(() => {
      result.current.handleScroll();
    });
    expect(setIsAtBottom).not.toHaveBeenCalled();
    expect(loadMoreTransactions).not.toHaveBeenCalled();
  });

  it("marks as atBottom when near the bottom", () => {
    const container = makeContainer({ scrollTop: 600, scrollHeight: 1000, clientHeight: 400 });
    const { result } = renderScrollHook({ chatContainerRef: { current: container } });

    act(() => {
      result.current.handleScroll();
    });

    expect(setIsAtBottom).toHaveBeenCalledWith(true);
  });

  it("marks as not atBottom when far from the bottom", () => {
    const container = makeContainer({ scrollTop: 100, scrollHeight: 1000, clientHeight: 400 });
    const { result } = renderScrollHook({ chatContainerRef: { current: container } });

    act(() => {
      result.current.handleScroll();
    });

    expect(setIsAtBottom).toHaveBeenCalledWith(false);
  });

  it("triggers loadMoreTransactions when scrollTop < 80, hasMore is true, and loadingMore is false", () => {
    const container = makeContainer({ scrollTop: 50, scrollHeight: 1000, clientHeight: 400 });
    const { result } = renderScrollHook({ chatContainerRef: { current: container }, hasMore: true, loadingMore: false });

    act(() => {
      result.current.handleScroll();
    });

    expect(loadMoreTransactions).toHaveBeenCalled();
  });

  it("does not trigger loadMoreTransactions when scrollTop >= 80", () => {
    const container = makeContainer({ scrollTop: 100, scrollHeight: 1000, clientHeight: 400 });
    const { result } = renderScrollHook({ chatContainerRef: { current: container }, hasMore: true, loadingMore: false });

    act(() => {
      result.current.handleScroll();
    });

    expect(loadMoreTransactions).not.toHaveBeenCalled();
  });

  it("does not trigger loadMoreTransactions when hasMore is false", () => {
    const container = makeContainer({ scrollTop: 50, scrollHeight: 1000, clientHeight: 400 });
    const { result } = renderScrollHook({ chatContainerRef: { current: container }, hasMore: false, loadingMore: false });

    act(() => {
      result.current.handleScroll();
    });

    expect(loadMoreTransactions).not.toHaveBeenCalled();
  });

  it("does not trigger loadMoreTransactions when loadingMore is true", () => {
    const container = makeContainer({ scrollTop: 50, scrollHeight: 1000, clientHeight: 400 });
    const { result } = renderScrollHook({ chatContainerRef: { current: container }, hasMore: true, loadingMore: true });

    act(() => {
      result.current.handleScroll();
    });

    expect(loadMoreTransactions).not.toHaveBeenCalled();
  });

  it("scrollToBottom calls scrollIntoView and sets isAtBottom to true", () => {
    const { result } = renderScrollHook();

    act(() => {
      result.current.scrollToBottom();
    });

    expect(bottomRef.current.scrollIntoView).toHaveBeenCalledWith({ behavior: "smooth", block: "end" });
    expect(setIsAtBottom).toHaveBeenCalledWith(true);
  });

  it("scrollToBottom handles null bottomRef gracefully", () => {
    const { result } = renderHook(() =>
      useScroll(
        { current: makeContainer() },
        { current: null },
        false,
        false,
        loadMoreTransactions,
        setIsAtBottom
      )
    );

    act(() => {
      result.current.scrollToBottom();
    });

    expect(setIsAtBottom).not.toHaveBeenCalled();
  });
});
