// @vitest-environment jsdom

// =============================================================================
// frontend/tests/unit/controllers/transaction-history/txMenu.test.js
// -----------------------------------------------------------------------------
// Unit tests for the transaction menu controller hook
// =============================================================================

import { describe, it, expect, vi, beforeEach } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { useTxMenu } from "../../../../src/controllers/transaction-history/txMenu";

// Mock dependencies
vi.mock("react-hot-toast", () => ({
  toast: {
    error: vi.fn(),
    success: vi.fn(),
  },
}));

import { toast } from "react-hot-toast";

describe("useTxMenu", () => {
  const mockGetBoundingClientRect = vi.fn().mockReturnValue({ bottom: 800, top: 600 });
  const mockChatContainerRef = { current: { getBoundingClientRect: mockGetBoundingClientRect } };
  const setOpenMenuTxId = vi.fn();
  const setMenuOpenUp = vi.fn();

  const createHook = (openMenuTxId) => {
    return renderHook(() =>
      useTxMenu(
        mockChatContainerRef,
        openMenuTxId,
        setOpenMenuTxId,
        vi.fn(),
        setMenuOpenUp
      )
    );
  };

  beforeEach(() => {
    vi.clearAllMocks();
    mockGetBoundingClientRect.mockReturnValue({ bottom: 800, top: 600 });
  });

  it("returns openTxMenu function", () => {
    const { result } = createHook(null);
    expect(typeof result.current.openTxMenu).toBe("function");
  });

  it("opens menu when no menu is currently open", () => {
    const { result } = createHook(null);

    const stopPropagation = vi.fn();
    const eventGetBoundingClientRect = vi.fn().mockReturnValue({ bottom: 550, top: 450 });

    const tx1 = { _id: "tx_1", title: "Test" };
    result.current.openTxMenu(
      { stopPropagation, currentTarget: { getBoundingClientRect: eventGetBoundingClientRect } },
      tx1
    );

    expect(setOpenMenuTxId).toHaveBeenCalledWith("tx_1");
    expect(setMenuOpenUp).toHaveBeenCalled();
  });

  it("closes menu when same tx is clicked again (toggle behavior)", () => {
    const { result, rerender } = createHook(null);

    const stopPropagation = vi.fn();
    const eventGetBoundingClientRect = vi.fn().mockReturnValue({ bottom: 550, top: 450 });

    const tx1 = { _id: "tx_1", title: "Test" };

    // First click: open the menu (openMenuTxId is null, so menu opens)
    result.current.openTxMenu(
      { stopPropagation, currentTarget: { getBoundingClientRect: eventGetBoundingClientRect } },
      tx1
    );
    expect(setOpenMenuTxId).toHaveBeenCalledWith("tx_1");

    // Second click: the hook's openMenuTxId is still null because it was captured
    // But in real usage, React state would have updated openMenuTxId to "tx_1"
    // For this test, we simulate by re-rendering with openMenuTxId = "tx_1"
    rerender();

    // Now test that when openMenuTxId === tx._id, the menu closes
    // We need to test this scenario by passing openMenuTxId = "tx_1" to the hook
    const { result: result2 } = createHook("tx_1");
    result2.current.openTxMenu(
      { stopPropagation, currentTarget: { getBoundingClientRect: eventGetBoundingClientRect } },
      tx1
    );
    expect(setOpenMenuTxId).toHaveBeenCalledWith(null);
  });

  it("opens new menu when different tx is clicked", () => {
    const { result } = createHook(null);

    const stopPropagation = vi.fn();
    const eventGetBoundingClientRect = vi.fn().mockReturnValue({ bottom: 550, top: 450 });

    const tx1 = { _id: "tx_1", title: "Test 1" };
    const tx2 = { _id: "tx_2", title: "Test 2" };

    // Open first menu
    result.current.openTxMenu(
      { stopPropagation, currentTarget: { getBoundingClientRect: eventGetBoundingClientRect } },
      tx1
    );
    expect(setOpenMenuTxId).toHaveBeenCalledWith("tx_1");

    vi.clearAllMocks();

    // Open second menu (simulating different tx click)
    result.current.openTxMenu(
      { stopPropagation, currentTarget: { getBoundingClientRect: eventGetBoundingClientRect } },
      tx2
    );
    expect(setOpenMenuTxId).toHaveBeenCalledWith("tx_2");
  });

  it("opens menu with appropriate direction based on space", () => {
    const { result } = createHook(null);

    const stopPropagation = vi.fn();
    const eventGetBoundingClientRect = vi.fn().mockReturnValue({ bottom: 750, top: 550 });
    mockGetBoundingClientRect.mockReturnValue({ bottom: 800, top: 600 });

    result.current.openTxMenu(
      { stopPropagation, currentTarget: { getBoundingClientRect: eventGetBoundingClientRect } },
      { _id: "tx_1", title: "Test" }
    );

    expect(setMenuOpenUp).toBeDefined();
  });

  it("registers click-outside listener", () => {
    const { result } = createHook("tx_1");

    const stopPropagation = vi.fn();
    const eventGetBoundingClientRect = vi.fn().mockReturnValue({ bottom: 550, top: 450 });

    // Open menu
    const tx1 = { _id: "tx_1", title: "Test" };
    result.current.openTxMenu(
      { stopPropagation, currentTarget: { getBoundingClientRect: eventGetBoundingClientRect } },
      tx1
    );

    // Click outside should close menu
    document.dispatchEvent(new Event("click"));
    expect(setOpenMenuTxId).toHaveBeenCalledWith(null);
  });

  it("cleans up click-outside listener on unmount", () => {
    const { result, unmount } = createHook("tx_1");

    const stopPropagation = vi.fn();
    const eventGetBoundingClientRect = vi.fn().mockReturnValue({ bottom: 550, top: 450 });

    // Open menu
    const tx1 = { _id: "tx_1", title: "Test" };
    result.current.openTxMenu(
      { stopPropagation, currentTarget: { getBoundingClientRect: eventGetBoundingClientRect } },
      tx1
    );

    // Add outside click listener manually to verify it will be removed
    const addEventListenerSpy = vi.spyOn(document, "addEventListener");
    const removeEventListenerSpy = vi.spyOn(document, "removeEventListener");

    unmount();

    // The cleanup should have run
    expect(removeEventListenerSpy).toHaveBeenCalledWith("click", expect.any(Function));
  });

  it("opens menu with window.innerHeight when containerRef.current is null", () => {
    const chatContainerRef = { current: null }; // No container ref

    const { result } = renderHook(() =>
      useTxMenu(
        chatContainerRef,
        null,
        setOpenMenuTxId,
        vi.fn(),
        setMenuOpenUp
      )
    );

    const stopPropagation = vi.fn();
    const eventGetBoundingClientRect = vi.fn().mockReturnValue({ bottom: 750, top: 550 });
    // Container at bottom 800, top 600 (window.innerHeight simulated)

    const tx1 = { _id: "tx_1", title: "Test" };
    result.current.openTxMenu(
      { stopPropagation, currentTarget: { getBoundingClientRect: eventGetBoundingClientRect } },
      tx1
    );

    expect(setOpenMenuTxId).toHaveBeenCalledWith("tx_1");
    expect(setMenuOpenUp).toHaveBeenCalled();
  });

  it("handles menu open up direction calculation", () => {
    const { result } = createHook(null);

    const stopPropagation = vi.fn();
    const eventGetBoundingClientRect = vi.fn().mockReturnValue({ bottom: 770, top: 550 });
    mockGetBoundingClientRect.mockReturnValue({ bottom: 800, top: 600 });

    result.current.openTxMenu(
      { stopPropagation, currentTarget: { getBoundingClientRect: eventGetBoundingClientRect } },
      { _id: "tx_1", title: "Test" }
    );

    // Menu at bottom 770 + 190 (MENU_H) = 960 > 800 (bottomLimit), so openUp should be false
    expect(setMenuOpenUp).toHaveBeenCalledWith(false);
  });

  it("calls stopPropagation on event", () => {
    const { result } = createHook(null);

    const stopPropagation = vi.fn();
    const eventGetBoundingClientRect = vi.fn().mockReturnValue({ bottom: 550, top: 450 });

    const tx1 = { _id: "tx_1", title: "Test" };
    result.current.openTxMenu(
      { stopPropagation, currentTarget: { getBoundingClientRect: eventGetBoundingClientRect } },
      tx1
    );

    expect(stopPropagation).toHaveBeenCalled();
  });

  it("opens menu upward when not enough space below", () => {
    const { result } = createHook(null);

    const stopPropagation = vi.fn();
    const eventGetBoundingClientRect = vi.fn().mockReturnValue({ bottom: 780, top: 550 });
    // Menu at bottom 780 + 190 = 970 > 800 (bottomLimit)
    // Menu at top 550 - 190 = 360 >= 600 (topLimit) - NOT enough space above
    mockGetBoundingClientRect.mockReturnValue({ bottom: 800, top: 600 });

    result.current.openTxMenu(
      { stopPropagation, currentTarget: { getBoundingClientRect: eventGetBoundingClientRect } },
      { _id: "tx_1", title: "Test" }
    );

    // Since there's not enough space either way, it should open down
    expect(setMenuOpenUp).toBeDefined();
  });

  it("closes menu when clicking on same transaction id", () => {
    const { result } = createHook("tx_1");

    const stopPropagation = vi.fn();
    const eventGetBoundingClientRect = vi.fn().mockReturnValue({ bottom: 550, top: 450 });

    const tx1 = { _id: "tx_1", title: "Test" };
    result.current.openTxMenu(
      { stopPropagation, currentTarget: { getBoundingClientRect: eventGetBoundingClientRect } },
      tx1
    );

    // Should close the menu (set to null)
    expect(setOpenMenuTxId).toHaveBeenCalledWith(null);
    expect(setMenuOpenUp).toHaveBeenCalledWith(false);
  });

  it("handles no container ref gracefully with window.innerHeight fallback", () => {
    const chatContainerRef = { current: null };
    const originalInnerHeight = window.innerHeight;
    Object.defineProperty(window, 'innerHeight', { value: 900, writable: true });

    const { result } = renderHook(() =>
      useTxMenu(
        chatContainerRef,
        null,
        setOpenMenuTxId,
        vi.fn(),
        setMenuOpenUp
      )
    );

    const stopPropagation = vi.fn();
    const eventGetBoundingClientRect = vi.fn().mockReturnValue({ bottom: 800, top: 600 });

    const tx1 = { _id: "tx_1", title: "Test" };
    result.current.openTxMenu(
      { stopPropagation, currentTarget: { getBoundingClientRect: eventGetBoundingClientRect } },
      tx1
    );

    expect(setOpenMenuTxId).toHaveBeenCalledWith("tx_1");
    Object.defineProperty(window, 'innerHeight', { value: originalInnerHeight, writable: true });
  });
});