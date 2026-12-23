// @vitest-environment jsdom

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useTxMenu } from "../../../../src/controllers/personal-expense/txMenu";

describe("useTxMenu controller", () => {
  const setOpenMenuTxId = vi.fn();
  const setMenuOpenUp = vi.fn();
  const setMenuOpenLeft = vi.fn();
  const chatContainerRef = { current: { getBoundingClientRect: () => ({ top: 0, bottom: 800 }) } };

  const renderMenuHook = (openMenuTxId = null) => {
    return renderHook(() =>
      useTxMenu(
        chatContainerRef,
        openMenuTxId,
        setOpenMenuTxId,
        false,
        setMenuOpenUp,
        false,
        setMenuOpenLeft
      )
    );
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns openTxMenu and closeTxMenu functions", () => {
    const { result } = renderMenuHook();
    expect(typeof result.current.openTxMenu).toBe("function");
    expect(typeof result.current.closeTxMenu).toBe("function");
  });

  it("closes menu when closeTxMenu is called", () => {
    const { result } = renderMenuHook("tx_1");

    act(() => {
      result.current.closeTxMenu();
    });

    expect(setOpenMenuTxId).toHaveBeenCalledWith(null);
    expect(setMenuOpenUp).toHaveBeenCalledWith(false);
    expect(setMenuOpenLeft).toHaveBeenCalledWith(false);
  });

  it("toggles (closes) menu if the same transaction menu is already open", () => {
    const { result } = renderMenuHook("tx_1");
    const event = { stopPropagation: vi.fn() };

    act(() => {
      result.current.openTxMenu(event, { _id: "tx_1" });
    });

    expect(event.stopPropagation).toHaveBeenCalled();
    expect(setOpenMenuTxId).toHaveBeenCalledWith(null);
  });

  it("opens menu downward when near top of container", () => {
    const { result } = renderMenuHook(null);
    const event = {
      stopPropagation: vi.fn(),
      currentTarget: {
        getBoundingClientRect: () => ({ top: 100, bottom: 150, right: 300 }),
      },
    };

    act(() => {
      result.current.openTxMenu(event, { _id: "tx_2" });
    });

    expect(setOpenMenuTxId).toHaveBeenCalledWith("tx_2");
    expect(setMenuOpenUp).toHaveBeenCalledWith(false); // rect.bottom + MENU_H (15 + 190 = 205) < bottomLimit (800), so not openUp
    expect(setMenuOpenLeft).toHaveBeenCalledWith(false); // fitsLeft = 300 - 192 >= 8 (true), so !fitsLeft is false
  });

  it("opens menu upward when near bottom of container", () => {
    const { result } = renderMenuHook(null);
    const event = {
      stopPropagation: vi.fn(),
      currentTarget: {
        getBoundingClientRect: () => ({ top: 750, bottom: 780, right: 300 }),
      },
    };

    act(() => {
      result.current.openTxMenu(event, { _id: "tx_3" });
    });

    expect(setOpenMenuTxId).toHaveBeenCalledWith("tx_3");
    expect(setMenuOpenUp).toHaveBeenCalledWith(true); // 780 + 190 > 800 and 750 - 190 >= 0
    expect(setMenuOpenLeft).toHaveBeenCalledWith(false);
  });

  it("opens menu to the right when button is too close to left edge", () => {
    const { result } = renderMenuHook(null);
    const event = {
      stopPropagation: vi.fn(),
      currentTarget: {
        getBoundingClientRect: () => ({ top: 100, bottom: 150, right: 100 }), // right - 192 = −92 < 8
      },
    };

    act(() => {
      result.current.openTxMenu(event, { _id: "tx_4" });
    });

    expect(setMenuOpenLeft).toHaveBeenCalledWith(true); // !fitsLeft is true
  });

  it("handles null chatContainerRef gracefully", () => {
    const nullContainerRef = { current: null };
    const { result } = renderHook(() =>
      useTxMenu(
        nullContainerRef,
        null,
        setOpenMenuTxId,
        false,
        setMenuOpenUp,
        false,
        setMenuOpenLeft
      )
    );
    const event = {
      stopPropagation: vi.fn(),
      currentTarget: {
        getBoundingClientRect: () => ({ top: 100, bottom: 150, right: 300 }),
      },
    };

    act(() => {
      result.current.openTxMenu(event, { _id: "tx_5" });
    });

    expect(setOpenMenuTxId).toHaveBeenCalledWith("tx_5");
  });

  it("closes menu on document click when open", () => {
    const { result } = renderMenuHook("tx_1");

    act(() => {
      document.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });

    expect(setOpenMenuTxId).toHaveBeenCalledWith(null);
  });

  it("does not attach outside click listener when openMenuTxId is null", () => {
    const addEventListenerSpy = vi.spyOn(document, "addEventListener");
    renderMenuHook(null);

    // Verify click listener wasn't added for null menu id
    expect(addEventListenerSpy).not.toHaveBeenCalledWith("click", expect.any(Function));
    addEventListenerSpy.mockRestore();
  });
});
