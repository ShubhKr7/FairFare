// @vitest-environment jsdom

// =============================================================================
// frontend/tests/unit/controllers/quick-add-expense-modal/close.test.js
// Unit tests for the quick-add-expense-modal close controller
// =============================================================================

import { describe, it, expect, vi, afterEach, beforeEach } from "vitest";
import { act, renderHook } from "@testing-library/react";

vi.mock("js-cookie", () => ({
  default: {
    get: vi.fn((key) => (key === "id" ? "user_123" : undefined)),
    set: vi.fn(),
    remove: vi.fn(),
  },
}));

vi.mock("react-hot-toast", () => {
  const mockToastFn = Object.assign(vi.fn(), {
    error: vi.fn(),
    success: vi.fn(),
    loading: vi.fn(),
    dismiss: vi.fn(),
  });
  return {
    default: mockToastFn,
    toast: mockToastFn,
  };
});

import { useHandleClose } from "../../../../src/controllers/quick-add-expense-modal/close";
import Cookies from "js-cookie";

describe("useHandleClose controller", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("resets all modal state to initial values", () => {
    const setMode = vi.fn();
    const setDescription = vi.fn();
    const setAmount = vi.fn();
    const prefillImageRef = { current: "data:image/png;base64,abc" };
    const setMagicPrompt = vi.fn();
    const setShowManual = vi.fn();
    const setSearchQuery = vi.fn();
    const setSuccessOverlay = vi.fn();
    const setSelectedFriends = vi.fn();
    const setSplitMode = vi.fn();
    const setCustomAmounts = vi.fn();
    const setPaidBy = vi.fn();
    const setIsFriendsFormOpen = vi.fn();
    const setIncludeMe = vi.fn();
    const onClose = vi.fn();

    const { result } = renderHook(
      () => useHandleClose({
        setMode, setDescription, setAmount, prefillImageRef,
        setMagicPrompt, setShowManual, setSearchQuery, setSuccessOverlay,
        setSelectedFriends, setSplitMode, setCustomAmounts, setPaidBy,
        setIsFriendsFormOpen, setIncludeMe, onClose
      })
    );

    act(() => {
      result.current.handleClose();
    });

    expect(setMode).toHaveBeenCalledWith("personal");
    expect(setDescription).toHaveBeenCalledWith("");
    expect(setAmount).toHaveBeenCalledWith("");
    expect(setIsFriendsFormOpen).toHaveBeenCalledWith(false);
    expect(setIncludeMe).toHaveBeenCalledWith(true);
    expect(onClose).toHaveBeenCalled();
  });

  it("nulls out prefillImageRef", () => {
    const mockPrefillImageRef = { current: "data:image/png;base64,abc123" };
    const setMode = vi.fn();
    const setDescription = vi.fn();
    const setAmount = vi.fn();
    const setMagicPrompt = vi.fn();
    const setShowManual = vi.fn();
    const setSearchQuery = vi.fn();
    const setSuccessOverlay = vi.fn();
    const setSelectedFriends = vi.fn();
    const setSplitMode = vi.fn();
    const setCustomAmounts = vi.fn();
    const setPaidBy = vi.fn();
    const setIsFriendsFormOpen = vi.fn();
    const setIncludeMe = vi.fn();
    const onClose = vi.fn();

    const { result } = renderHook(
      () => useHandleClose({
        setMode, setDescription, setAmount, prefillImageRef: mockPrefillImageRef,
        setMagicPrompt, setShowManual, setSearchQuery, setSuccessOverlay,
        setSelectedFriends, setSplitMode, setCustomAmounts, setPaidBy,
        setIsFriendsFormOpen, setIncludeMe, onClose
      })
    );

    act(() => {
      result.current.handleClose();
    });

    expect(mockPrefillImageRef.current).toBeNull();
  });

  it("clears magicPrompt", () => {
    const setMagicPrompt = vi.fn();
    const setMode = vi.fn();
    const setDescription = vi.fn();
    const setAmount = vi.fn();
    const prefillImageRef = { current: null };
    const setShowManual = vi.fn();
    const setSearchQuery = vi.fn();
    const setSuccessOverlay = vi.fn();
    const setSelectedFriends = vi.fn();
    const setSplitMode = vi.fn();
    const setCustomAmounts = vi.fn();
    const setPaidBy = vi.fn();
    const setIsFriendsFormOpen = vi.fn();
    const setIncludeMe = vi.fn();
    const onClose = vi.fn();

    const { result } = renderHook(
      () => useHandleClose({
        setMagicPrompt, setMode, setDescription, setAmount, prefillImageRef,
        setShowManual, setSearchQuery, setSuccessOverlay,
        setSelectedFriends, setSplitMode, setCustomAmounts, setPaidBy,
        setIsFriendsFormOpen, setIncludeMe, onClose
      })
    );

    act(() => {
      result.current.handleClose();
    });

    expect(setMagicPrompt).toHaveBeenCalledWith("");
  });

  it("sets showManual to false", () => {
    const setShowManual = vi.fn();
    const setMode = vi.fn();
    const setDescription = vi.fn();
    const setAmount = vi.fn();
    const prefillImageRef = { current: null };
    const setMagicPrompt = vi.fn();
    const setSearchQuery = vi.fn();
    const setSuccessOverlay = vi.fn();
    const setSelectedFriends = vi.fn();
    const setSplitMode = vi.fn();
    const setCustomAmounts = vi.fn();
    const setPaidBy = vi.fn();
    const setIsFriendsFormOpen = vi.fn();
    const setIncludeMe = vi.fn();
    const onClose = vi.fn();

    const { result } = renderHook(
      () => useHandleClose({
        setShowManual, setMode, setDescription, setAmount, prefillImageRef,
        setMagicPrompt, setSearchQuery, setSuccessOverlay,
        setSelectedFriends, setSplitMode, setCustomAmounts, setPaidBy,
        setIsFriendsFormOpen, setIncludeMe, onClose
      })
    );

    act(() => {
      result.current.handleClose();
    });

    expect(setShowManual).toHaveBeenCalledWith(false);
  });

  it("sets searchQuery to empty string", () => {
    const setSearchQuery = vi.fn();
    const setMode = vi.fn();
    const setDescription = vi.fn();
    const setAmount = vi.fn();
    const prefillImageRef = { current: null };
    const setMagicPrompt = vi.fn();
    const setShowManual = vi.fn();
    const setSuccessOverlay = vi.fn();
    const setSelectedFriends = vi.fn();
    const setSplitMode = vi.fn();
    const setCustomAmounts = vi.fn();
    const setPaidBy = vi.fn();
    const setIsFriendsFormOpen = vi.fn();
    const setIncludeMe = vi.fn();
    const onClose = vi.fn();

    const { result } = renderHook(
      () => useHandleClose({
        setSearchQuery, setMode, setDescription, setAmount, prefillImageRef,
        setMagicPrompt, setShowManual, setSuccessOverlay,
        setSelectedFriends, setSplitMode, setCustomAmounts, setPaidBy,
        setIsFriendsFormOpen, setIncludeMe, onClose
      })
    );

    act(() => {
      result.current.handleClose();
    });

    expect(setSearchQuery).toHaveBeenCalledWith("");
  });

  it("sets successOverlay to null", () => {
    const setSuccessOverlay = vi.fn();
    const setMode = vi.fn();
    const setDescription = vi.fn();
    const setAmount = vi.fn();
    const prefillImageRef = { current: null };
    const setMagicPrompt = vi.fn();
    const setShowManual = vi.fn();
    const setSearchQuery = vi.fn();
    const setSelectedFriends = vi.fn();
    const setSplitMode = vi.fn();
    const setCustomAmounts = vi.fn();
    const setPaidBy = vi.fn();
    const setIsFriendsFormOpen = vi.fn();
    const setIncludeMe = vi.fn();
    const onClose = vi.fn();

    const { result } = renderHook(
      () => useHandleClose({
        setSuccessOverlay, setMode, setDescription, setAmount, prefillImageRef,
        setMagicPrompt, setShowManual, setSearchQuery,
        setSelectedFriends, setSplitMode, setCustomAmounts, setPaidBy,
        setIsFriendsFormOpen, setIncludeMe, onClose
      })
    );

    act(() => {
      result.current.handleClose();
    });

    expect(setSuccessOverlay).toHaveBeenCalledWith(null);
  });

  it("sets selectedFriends to empty array", () => {
    const setSelectedFriends = vi.fn();
    const setMode = vi.fn();
    const setDescription = vi.fn();
    const setAmount = vi.fn();
    const prefillImageRef = { current: null };
    const setMagicPrompt = vi.fn();
    const setShowManual = vi.fn();
    const setSearchQuery = vi.fn();
    const setSuccessOverlay = vi.fn();
    const setSplitMode = vi.fn();
    const setCustomAmounts = vi.fn();
    const setPaidBy = vi.fn();
    const setIsFriendsFormOpen = vi.fn();
    const setIncludeMe = vi.fn();
    const onClose = vi.fn();

    const { result } = renderHook(
      () => useHandleClose({
        setSelectedFriends, setMode, setDescription, setAmount, prefillImageRef,
        setMagicPrompt, setShowManual, setSearchQuery, setSuccessOverlay,
        setSplitMode, setCustomAmounts, setPaidBy, setIsFriendsFormOpen, setIncludeMe, onClose
      })
    );

    act(() => {
      result.current.handleClose();
    });

    expect(setSelectedFriends).toHaveBeenCalledWith([]);
  });

  it("sets splitMode to equally", () => {
    const setSplitMode = vi.fn();
    const setMode = vi.fn();
    const setDescription = vi.fn();
    const setAmount = vi.fn();
    const prefillImageRef = { current: null };
    const setMagicPrompt = vi.fn();
    const setShowManual = vi.fn();
    const setSearchQuery = vi.fn();
    const setSuccessOverlay = vi.fn();
    const setSelectedFriends = vi.fn();
    const setCustomAmounts = vi.fn();
    const setPaidBy = vi.fn();
    const setIsFriendsFormOpen = vi.fn();
    const setIncludeMe = vi.fn();
    const onClose = vi.fn();

    const { result } = renderHook(
      () => useHandleClose({
        setSplitMode, setMode, setDescription, setAmount, prefillImageRef,
        setMagicPrompt, setShowManual, setSearchQuery, setSuccessOverlay,
        setSelectedFriends, setCustomAmounts, setPaidBy, setIsFriendsFormOpen, setIncludeMe, onClose
      })
    );

    act(() => {
      result.current.handleClose();
    });

    expect(setSplitMode).toHaveBeenCalledWith("equally");
  });

  it("sets customAmounts to empty object", () => {
    const setCustomAmounts = vi.fn();
    const setMode = vi.fn();
    const setDescription = vi.fn();
    const setAmount = vi.fn();
    const prefillImageRef = { current: null };
    const setMagicPrompt = vi.fn();
    const setShowManual = vi.fn();
    const setSearchQuery = vi.fn();
    const setSuccessOverlay = vi.fn();
    const setSelectedFriends = vi.fn();
    const setSplitMode = vi.fn();
    const setPaidBy = vi.fn();
    const setIsFriendsFormOpen = vi.fn();
    const setIncludeMe = vi.fn();
    const onClose = vi.fn();

    const { result } = renderHook(
      () => useHandleClose({
        setCustomAmounts, setMode, setDescription, setAmount, prefillImageRef,
        setMagicPrompt, setShowManual, setSearchQuery, setSuccessOverlay,
        setSelectedFriends, setSplitMode, setPaidBy, setIsFriendsFormOpen, setIncludeMe, onClose
      })
    );

    act(() => {
      result.current.handleClose();
    });

    expect(setCustomAmounts).toHaveBeenCalledWith({});
  });

  it("sets paidBy to current user id from cookies", () => {
    const setPaidBy = vi.fn();
    const setMode = vi.fn();
    const setDescription = vi.fn();
    const setAmount = vi.fn();
    const prefillImageRef = { current: null };
    const setMagicPrompt = vi.fn();
    const setShowManual = vi.fn();
    const setSearchQuery = vi.fn();
    const setSuccessOverlay = vi.fn();
    const setSelectedFriends = vi.fn();
    const setSplitMode = vi.fn();
    const setCustomAmounts = vi.fn();
    const setIsFriendsFormOpen = vi.fn();
    const setIncludeMe = vi.fn();
    const onClose = vi.fn();

    const { result } = renderHook(
      () => useHandleClose({
        setPaidBy, setMode, setDescription, setAmount, prefillImageRef,
        setMagicPrompt, setShowManual, setSearchQuery, setSuccessOverlay,
        setSelectedFriends, setSplitMode, setCustomAmounts, setIsFriendsFormOpen, setIncludeMe, onClose
      })
    );

    act(() => {
      result.current.handleClose();
    });

    expect(setPaidBy).toHaveBeenCalledWith("user_123");
  });

  it("falls back to empty string for paidBy when no user id cookie exists", () => {
    vi.mocked(Cookies.get).mockReturnValueOnce(undefined);

    const setPaidBy = vi.fn();
    const setMode = vi.fn();
    const setDescription = vi.fn();
    const setAmount = vi.fn();
    const prefillImageRef = { current: null };
    const setMagicPrompt = vi.fn();
    const setShowManual = vi.fn();
    const setSearchQuery = vi.fn();
    const setSuccessOverlay = vi.fn();
    const setSelectedFriends = vi.fn();
    const setSplitMode = vi.fn();
    const setCustomAmounts = vi.fn();
    const setIsFriendsFormOpen = vi.fn();
    const setIncludeMe = vi.fn();
    const onClose = vi.fn();

    const { result } = renderHook(
      () => useHandleClose({
        setPaidBy, setMode, setDescription, setAmount, prefillImageRef,
        setMagicPrompt, setShowManual, setSearchQuery, setSuccessOverlay,
        setSelectedFriends, setSplitMode, setCustomAmounts, setPaidBy, setIsFriendsFormOpen, setIncludeMe, onClose
      })
    );

    act(() => {
      result.current.handleClose();
    });

    expect(setPaidBy).toHaveBeenCalledWith("");
  });
});