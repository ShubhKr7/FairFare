// @vitest-environment jsdom

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { usePersonalExpenseEffects } from "../../../../src/controllers/personal-expense/effects";

describe("usePersonalExpenseEffects controller", () => {
  const fetchData = vi.fn();
  const handleScroll = vi.fn();
  const scrollToBottom = vi.fn();
  const handleScrollTop = vi.fn();
  const chatContainerRef = { current: { addEventListener: vi.fn(), removeEventListener: vi.fn() } };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("calls handleScrollTop and fetchData and attaches scroll listener on mount", () => {
    renderHook(() =>
      usePersonalExpenseEffects(
        fetchData,
        [],
        false,
        chatContainerRef,
        handleScroll,
        scrollToBottom,
        handleScrollTop
      )
    );

    expect(handleScrollTop).toHaveBeenCalled();
    expect(fetchData).toHaveBeenCalled();
    expect(handleScroll).toHaveBeenCalled();
    expect(chatContainerRef.current.addEventListener).toHaveBeenCalledWith("scroll", handleScroll);
  });

  it("scrolls to bottom and calls handleScroll when txLoading changes and transactions exist", () => {
    const rafSpy = vi.spyOn(window, "requestAnimationFrame").mockImplementation((cb) => cb());

    const { rerender } = renderHook(
      ({ txLoading, transactions }) =>
        usePersonalExpenseEffects(
          fetchData,
          transactions,
          txLoading,
          chatContainerRef,
          handleScroll,
          scrollToBottom,
          handleScrollTop
        ),
      {
        initialProps: { txLoading: false, transactions: [{ _id: "1", title: "Test" }] },
      }
    );

    // Change txLoading to true
    rerender({ txLoading: true, transactions: [{ _id: "1", title: "Test" }] });

    expect(scrollToBottom).toHaveBeenCalled();
    expect(handleScroll).toHaveBeenCalled();

    rafSpy.mockRestore();
  });

  it("does not scroll to bottom when transactions array is empty", () => {
    const rafSpy = vi.spyOn(window, "requestAnimationFrame").mockImplementation((cb) => cb());

    const { rerender } = renderHook(
      ({ txLoading, transactions }) =>
        usePersonalExpenseEffects(
          fetchData,
          transactions,
          txLoading,
          chatContainerRef,
          handleScroll,
          scrollToBottom,
          handleScrollTop
        ),
      {
        initialProps: { txLoading: false, transactions: [] },
      }
    );

    rerender({ txLoading: true, transactions: [] });

    expect(scrollToBottom).not.toHaveBeenCalled();
    rafSpy.mockRestore();
  });

  it("cleans up scroll listener on unmount", () => {
    const { unmount } = renderHook(() =>
      usePersonalExpenseEffects(
        fetchData,
        [],
        false,
        chatContainerRef,
        handleScroll,
        scrollToBottom,
        handleScrollTop
      )
    );

    unmount();

    expect(chatContainerRef.current.removeEventListener).toHaveBeenCalledWith("scroll", handleScroll);
  });

  it("handles null chatContainerRef gracefully", () => {
    const nullRef = { current: null };
    const { unmount } = renderHook(() =>
      usePersonalExpenseEffects(
        fetchData,
        [],
        false,
        nullRef,
        handleScroll,
        scrollToBottom,
        handleScrollTop
      )
    );

    expect(handleScroll).toHaveBeenCalled();
    expect(() => unmount()).not.toThrow();
  });

  it("triggers silent fetchData when online event fires", () => {
    renderHook(() =>
      usePersonalExpenseEffects(
        fetchData,
        [],
        false,
        chatContainerRef,
        handleScroll,
        scrollToBottom,
        handleScrollTop
      )
    );

    expect(fetchData).toHaveBeenCalledTimes(1);

    // Dispatch online event
    act(() => {
      window.dispatchEvent(new Event("online"));
    });

    expect(fetchData).toHaveBeenCalledTimes(2);
    expect(fetchData).toHaveBeenCalledWith(true);
  });
});
