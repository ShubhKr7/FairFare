// @vitest-environment jsdom

// =============================================================================
// frontend/tests/unit/controllers/quick-add-expense-modal/fetch.test.js
// Unit tests for the quick-add-expense-modal fetch controllers
// =============================================================================

import { describe, it, expect, vi, afterEach, beforeEach } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { useFetchQuickAddData, usePrefillEffect } from "../../../../src/controllers/quick-add-expense-modal/fetch";
import api from "../../../../src/utils/api";
import { toast } from "react-hot-toast";
import Cookies from "js-cookie";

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
    info: vi.fn(),
  });
  return {
    default: mockToastFn,
    toast: mockToastFn,
  };
});

vi.mock("../../../../src/utils/api", () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
  },
}));

describe("useFetchQuickAddData controller", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("seeds paidBy with current user id on mount", () => {
    const setPaidBy = vi.fn();

    const { result } = renderHook(
      () => useFetchQuickAddData({
        mode: "personal",
        trips: [],
        friends: [],
        setTrips: vi.fn(),
        setTripsLoading: vi.fn(),
        setFriends: vi.fn(),
        setFriendsLoading: vi.fn(),
        setPaidBy
      })
    );

    expect(setPaidBy).toHaveBeenCalledWith("user_123");
  });

  it("fetches trips when mode is group and trips is empty", async () => {
    const mockSetTrips = vi.fn();
    const mockSetTripsLoading = vi.fn();
    const setPaidBy = vi.fn();
    const setFriends = vi.fn();
    const setFriendsLoading = vi.fn();

    api.get.mockResolvedValue({
      status: 200,
      data: [
        { _id: "group_1", name: "Work Trip", members: [{ _id: "user_1", username: "alice" }] }
      ]
    });

    const { result } = renderHook(
      () => useFetchQuickAddData({
        mode: "group",
        trips: [],
        friends: [],
        setTrips: mockSetTrips,
        setTripsLoading: mockSetTripsLoading,
        setFriends,
        setFriendsLoading,
        setPaidBy
      })
    );

    await act(async () => {
      await result.current.fetchTrips();
    });

    expect(mockSetTripsLoading).toHaveBeenCalledWith(true);
    expect(mockSetTripsLoading).toHaveBeenLastCalledWith(false);
  });

  it("fetches friends when mode is friends and friends is empty", async () => {
    const mockFriends = [{ friend: { _id: "friend_123", username: "alice" } }];
    const mockSetFriends = vi.fn();
    const mockSetFriendsLoading = vi.fn();

    api.get.mockResolvedValue({
      status: 200,
      data: { user: { friends: mockFriends } }
    });

    const { result } = renderHook(
      () => useFetchQuickAddData({
        mode: "friends",
        trips: [],
        friends: [],
        setTrips: vi.fn(),
        setTripsLoading: vi.fn(),
        setFriends: mockSetFriends,
        setFriendsLoading: mockSetFriendsLoading,
        setPaidBy: vi.fn()
      })
    );

    await act(async () => {
      await result.current.fetchFriends();
    });

    expect(mockSetFriendsLoading).toHaveBeenCalledWith(true);
    expect(mockSetFriendsLoading).toHaveBeenLastCalledWith(false);
    expect(mockSetFriends).toHaveBeenCalledWith(mockFriends);
  });

  it("does not fetch trips when mode is group and trips already has data", () => {
    const mockTrips = [{ _id: "group_1", name: "Work Trip" }];
    const mockSetTripsLoading = vi.fn();

    const { result } = renderHook(
      () => useFetchQuickAddData({
        mode: "group",
        trips: mockTrips,
        friends: [],
        setTrips: vi.fn(),
        setTripsLoading: mockSetTripsLoading,
        setFriends: vi.fn(),
        setFriendsLoading: vi.fn(),
        setPaidBy: vi.fn()
      })
    );

    // trips.length > 0, so fetchTrips should NOT be called
    expect(mockSetTripsLoading).not.toHaveBeenCalled();
  });

  it("does not fetch friends when mode is friends and friends already has data", () => {
    const mockFriends = [{ friend: { _id: "friend_123", username: "alice" } }];
    const mockSetFriendsLoading = vi.fn();

    const { result } = renderHook(
      () => useFetchQuickAddData({
        mode: "friends",
        trips: [],
        friends: mockFriends,
        setTrips: vi.fn(),
        setTripsLoading: vi.fn(),
        setFriends: vi.fn(),
        setFriendsLoading: mockSetFriendsLoading,
        setPaidBy: vi.fn()
      })
    );

    // friends.length > 0, so fetchFriends should NOT be called
    expect(mockSetFriendsLoading).not.toHaveBeenCalled();
  });

  it("handles error when trips fetch fails", async () => {
    const mockSetTripsLoading = vi.fn();
    const consoleErrorSpy = vi.spyOn(console, "error").mockImplementation();

    api.get.mockRejectedValueOnce(new Error("Network error"));

    const { result } = renderHook(
      () => useFetchQuickAddData({
        mode: "group",
        trips: [],
        friends: [],
        setTrips: vi.fn(),
        setTripsLoading: mockSetTripsLoading,
        setFriends: vi.fn(),
        setFriendsLoading: vi.fn(),
        setPaidBy: vi.fn()
      })
    );

    await act(async () => {
      await result.current.fetchTrips();
    });

    expect(consoleErrorSpy).toHaveBeenCalledWith("Failed to load trips:", expect.any(Error));
    expect(mockSetTripsLoading).toHaveBeenLastCalledWith(false);
    consoleErrorSpy.mockRestore();
  });

  it("handles error when friends fetch fails", async () => {
    const mockSetFriendsLoading = vi.fn();
    const consoleErrorSpy = vi.spyOn(console, "error").mockImplementation();

    api.get.mockRejectedValueOnce(new Error("Network error"));

    const { result } = renderHook(
      () => useFetchQuickAddData({
        mode: "friends",
        trips: [],
        friends: [],
        setTrips: vi.fn(),
        setTripsLoading: vi.fn(),
        setFriends: vi.fn(),
        setFriendsLoading: mockSetFriendsLoading,
        setPaidBy: vi.fn()
      })
    );

    await act(async () => {
      await result.current.fetchFriends();
    });

    expect(consoleErrorSpy).toHaveBeenCalledWith("Failed to load friends:", expect.any(Error));
    expect(mockSetFriendsLoading).toHaveBeenLastCalledWith(false);
    consoleErrorSpy.mockRestore();
  });

  it("shows toast error when friends fetch fails", async () => {
    const mockSetFriendsLoading = vi.fn();

    api.get.mockRejectedValueOnce(new Error("Network error"));

    const consoleErrorSpy = vi.spyOn(console, "error").mockImplementation();

    const { result } = renderHook(
      () => useFetchQuickAddData({
        mode: "friends",
        trips: [],
        friends: [],
        setTrips: vi.fn(),
        setTripsLoading: vi.fn(),
        setFriends: vi.fn(),
        setFriendsLoading: mockSetFriendsLoading,
        setPaidBy: vi.fn()
      })
    );

    await act(async () => {
      await result.current.fetchFriends();
    });

    expect(toast.error).toHaveBeenCalledWith("Failed to load friends list");
    expect(mockSetFriendsLoading).toHaveBeenLastCalledWith(false);
    consoleErrorSpy.mockRestore();
  });

  it("does not call the API when the user id cookie is missing", async () => {
    vi.spyOn(Cookies, "get").mockReturnValue(undefined);
    const mockSetTripsLoading = vi.fn();

    const { result } = renderHook(
      () => useFetchQuickAddData({
        mode: "group",
        trips: [],
        friends: [],
        setTrips: vi.fn(),
        setTripsLoading: mockSetTripsLoading,
        setFriends: vi.fn(),
        setFriendsLoading: vi.fn(),
        setPaidBy: vi.fn()
      })
    );

    await act(async () => {
      await result.current.fetchTrips();
    });

    expect(api.get).not.toHaveBeenCalled();
    expect(mockSetTripsLoading).toHaveBeenLastCalledWith(false);
  });

  it("does not seed paidBy when the user id cookie is missing", () => {
    vi.spyOn(Cookies, "get").mockReturnValue(undefined);
    api.get.mockResolvedValue({ status: 200, data: [] });
    const setPaidBy = vi.fn();

    renderHook(
      () => useFetchQuickAddData({
        mode: "group",
        trips: [],
        friends: [],
        setTrips: vi.fn(),
        setTripsLoading: vi.fn(),
        setFriends: vi.fn(),
        setFriendsLoading: vi.fn(),
        setPaidBy
      })
    );

    expect(setPaidBy).not.toHaveBeenCalled();
  });

  it("does not set friends when the 200 response has no user", async () => {
    api.get.mockResolvedValue({ status: 200, data: {} });
    const mockSetFriends = vi.fn();

    const { result } = renderHook(
      () => useFetchQuickAddData({
        mode: "friends",
        trips: [],
        friends: [],
        setTrips: vi.fn(),
        setTripsLoading: vi.fn(),
        setFriends: mockSetFriends,
        setFriendsLoading: vi.fn(),
        setPaidBy: vi.fn()
      })
    );

    await act(async () => {
      await result.current.fetchFriends();
    });

    expect(mockSetFriends).not.toHaveBeenCalled();
  });

  it("defaults friends to an empty array when the user has no friends key", async () => {
    api.get.mockResolvedValue({ status: 200, data: { user: {} } });
    const mockSetFriends = vi.fn();

    const { result } = renderHook(
      () => useFetchQuickAddData({
        mode: "friends",
        trips: [],
        friends: [],
        setTrips: vi.fn(),
        setTripsLoading: vi.fn(),
        setFriends: mockSetFriends,
        setFriendsLoading: vi.fn(),
        setPaidBy: vi.fn()
      })
    );

    await act(async () => {
      await result.current.fetchFriends();
    });

    expect(mockSetFriends).toHaveBeenCalledWith([]);
  });
});

describe("usePrefillEffect controller", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("applies prefill description and amount", () => {
    const setDescription = vi.fn();
    const setAmount = vi.fn();
    const setSelectedFriends = vi.fn();
    const setIsFriendsFormOpen = vi.fn();
    const prefillImageRef = { current: null };
    const setShowManual = vi.fn();

    const { result } = renderHook(
      () => usePrefillEffect({
        isOpen: true,
        prefill: { description: "From UPI", amount: "500" },
        setDescription,
        setAmount,
        setSelectedFriends,
        setIsFriendsFormOpen,
        prefillImageRef,
        setShowManual,
      })
    );

    expect(setDescription).toHaveBeenCalledWith("From UPI");
    expect(setAmount).toHaveBeenCalledWith("500");
    expect(setShowManual).toHaveBeenCalledWith(true);
    expect(prefillImageRef.current).toBeNull();
  });

  it("sets friends and opens friends form when friends array provided", () => {
    const setDescription = vi.fn();
    const setAmount = vi.fn();
    const setSelectedFriends = vi.fn();
    const setIsFriendsFormOpen = vi.fn();
    const prefillImageRef = { current: null };
    const setShowManual = vi.fn();
    const friends = [{ friend: { _id: "friend_123", username: "alice" } }];

    const { result } = renderHook(
      () => usePrefillEffect({
        isOpen: true,
        prefill: {
          description: "Test",
          amount: "100",
          friends: friends
        },
        setDescription,
        setAmount,
        setSelectedFriends,
        setIsFriendsFormOpen,
        prefillImageRef,
        setShowManual,
      })
    );

    expect(setSelectedFriends).toHaveBeenCalledWith(friends);
    expect(setIsFriendsFormOpen).toHaveBeenCalledWith(true);
  });

  it("stores image as data URL when prefill has image", () => {
    const setDescription = vi.fn();
    const setAmount = vi.fn();
    const setSelectedFriends = vi.fn();
    const setIsFriendsFormOpen = vi.fn();
    const prefillImageRef = { current: null };
    const setShowManual = vi.fn();
    const testDataUrl = "data:image/png;base64,abc123";

    const { result } = renderHook(
      () => usePrefillEffect({
        isOpen: true,
        prefill: {
          description: "Test",
          amount: "100",
          image: testDataUrl
        },
        setDescription,
        setAmount,
        setSelectedFriends,
        setIsFriendsFormOpen,
        prefillImageRef,
        setShowManual,
      })
    );

    expect(prefillImageRef.current).toBe(testDataUrl);
    expect(setShowManual).toHaveBeenCalledWith(true);
  });

  it("does not apply prefill when isOpen is false", () => {
    const setDescription = vi.fn();
    const setAmount = vi.fn();
    const setSelectedFriends = vi.fn();
    const setIsFriendsFormOpen = vi.fn();
    const prefillImageRef = { current: null };
    const setShowManual = vi.fn();

    const { result } = renderHook(
      () => usePrefillEffect({
        isOpen: false,
        prefill: { description: "From UPI", amount: "500" },
        setDescription,
        setAmount,
        setSelectedFriends,
        setIsFriendsFormOpen,
        prefillImageRef,
        setShowManual,
      })
    );

    expect(setDescription).not.toHaveBeenCalled();
    expect(setAmount).not.toHaveBeenCalled();
    expect(setShowManual).not.toHaveBeenCalled();
  });

  it("does not apply prefill when prefill is null", () => {
    const setDescription = vi.fn();
    const setAmount = vi.fn();
    const setSelectedFriends = vi.fn();
    const setIsFriendsFormOpen = vi.fn();
    const prefillImageRef = { current: null };
    const setShowManual = vi.fn();

    const { result } = renderHook(
      () => usePrefillEffect({
        isOpen: true,
        prefill: null,
        setDescription,
        setAmount,
        setSelectedFriends,
        setIsFriendsFormOpen,
        prefillImageRef,
        setShowManual,
      })
    );

    expect(setDescription).not.toHaveBeenCalled();
  });

  it("skips description and amount setters when the prefill has neither", () => {
    const setDescription = vi.fn();
    const setAmount = vi.fn();
    const prefillImageRef = { current: null };
    const setShowManual = vi.fn();

    const { result } = renderHook(
      () => usePrefillEffect({
        isOpen: true,
        prefill: {},
        setDescription,
        setAmount,
        setSelectedFriends: vi.fn(),
        setIsFriendsFormOpen: vi.fn(),
        prefillImageRef,
        setShowManual,
      })
    );

    expect(setDescription).not.toHaveBeenCalled();
    expect(setAmount).not.toHaveBeenCalled();
    expect(prefillImageRef.current).toBeNull();
    expect(setShowManual).toHaveBeenCalledWith(true);
  });

  it("does not open the friends form when prefill.friends is empty", () => {
    const setSelectedFriends = vi.fn();
    const setIsFriendsFormOpen = vi.fn();
    const prefillImageRef = { current: null };

    const { result } = renderHook(
      () => usePrefillEffect({
        isOpen: true,
        prefill: { friends: [] },
        setDescription: vi.fn(),
        setAmount: vi.fn(),
        setSelectedFriends,
        setIsFriendsFormOpen,
        prefillImageRef,
        setShowManual: vi.fn(),
      })
    );

    expect(setSelectedFriends).not.toHaveBeenCalled();
    expect(setIsFriendsFormOpen).not.toHaveBeenCalled();
  });

  it("does not open the friends form when prefill.friends is not an array", () => {
    const setSelectedFriends = vi.fn();
    const setIsFriendsFormOpen = vi.fn();
    const prefillImageRef = { current: null };

    const { result } = renderHook(
      () => usePrefillEffect({
        isOpen: true,
        prefill: { friends: "not-an-array" },
        setDescription: vi.fn(),
        setAmount: vi.fn(),
        setSelectedFriends,
        setIsFriendsFormOpen,
        prefillImageRef,
        setShowManual: vi.fn(),
      })
    );

    expect(setSelectedFriends).not.toHaveBeenCalled();
    expect(setIsFriendsFormOpen).not.toHaveBeenCalled();
  });

  it("ignores a prefill image that is not a data URL string", () => {
    const prefillImageRef = { current: null };

    const { result } = renderHook(
      () => usePrefillEffect({
        isOpen: true,
        prefill: { image: "https://example.com/photo.png" },
        setDescription: vi.fn(),
        setAmount: vi.fn(),
        setSelectedFriends: vi.fn(),
        setIsFriendsFormOpen: vi.fn(),
        prefillImageRef,
        setShowManual: vi.fn(),
      })
    );

    expect(prefillImageRef.current).toBeNull();
  });
});