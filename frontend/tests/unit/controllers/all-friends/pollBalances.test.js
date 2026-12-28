// @vitest-environment jsdom

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";

const mockApiPost = vi.fn();
vi.mock("../../../../src/utils/api", () => ({
  __esModule: true,
  default: {
    post: (...args) => mockApiPost(...args),
  },
}));

import { usePollBalances } from "../../../../src/controllers/all-friends/pollBalances";

describe("usePollBalances", () => {
  const setFriends = vi.fn();
  const user = { _id: "u1" };
  const friends = [
    { _id: "1", balance: 100, friend: { _id: "f1", username: "old-a", profilePhotoUrl: "old-a.jpg" } },
    { _id: "2", balance: -50, friend: { _id: "f2", username: "old-b", profilePhotoUrl: "old-b.jpg" } },
    { _id: "3", balance: 0, friend: { _id: "f3", username: "old-c", profilePhotoUrl: "old-c.jpg" } },
  ];

  beforeEach(() => {
    vi.useFakeTimers();
    setFriends.mockClear();
    mockApiPost.mockReset();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("does not start polling when the user has no id", () => {
    const { unmount } = renderHook(() => usePollBalances(null, setFriends));

    vi.advanceTimersByTime(10000);

    expect(mockApiPost).not.toHaveBeenCalled();
    expect(setFriends).not.toHaveBeenCalled();
    unmount();
  });

  it("does not start polling for an undefined user", () => {
    const { unmount } = renderHook(() => usePollBalances(undefined, setFriends));

    vi.advanceTimersByTime(10000);

    expect(mockApiPost).not.toHaveBeenCalled();
    unmount();
  });

  it("polls every 2 seconds and merges updated balances into friends", async () => {
    mockApiPost.mockResolvedValue({
      data: [
        {
          friendId: "f2",
          balance: 42,
          username: "new-b",
          profilePhotoUrl: "new-b.jpg",
        },
      ],
    });

    renderHook(() => usePollBalances(user, setFriends));

    vi.advanceTimersByTime(2000);
    await act(async () => {});

    expect(mockApiPost).toHaveBeenCalledTimes(1);
    expect(mockApiPost).toHaveBeenCalledWith(
      expect.stringContaining("/user/get-updated-friend-balances"),
      { userId: "u1" }
    );

    expect(setFriends).toHaveBeenCalledTimes(1);
    const updater = setFriends.mock.calls[0][0];
    const next = updater(friends);

    // f2 was updated on every available field
    expect(next[1]).toEqual({
      _id: "2",
      balance: 42,
      friend: { _id: "f2", username: "new-b", profilePhotoUrl: "new-b.jpg" },
    });

    // f1 and f3 have no server entry → returned untouched
    expect(next[0]).toBe(friends[0]);
    expect(next[2]).toBe(friends[2]);
  });

  it("keeps previous values when updated fields are missing", async () => {
    mockApiPost.mockResolvedValue({
      data: [{ friendId: "f1" }],
    });

    renderHook(() => usePollBalances(user, setFriends));

    vi.advanceTimersByTime(2000);
    await act(async () => {});

    const updater = setFriends.mock.calls[0][0];
    const next = updater(friends);

    expect(next[0]).toEqual({
      _id: "1",
      balance: 100,
      friend: { _id: "f1", username: "old-a", profilePhotoUrl: "old-a.jpg" },
    });
  });

  it("logs an error when the poll request fails and keeps polling", async () => {
    mockApiPost.mockRejectedValue(new Error("offline"));
    const consoleErrorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    const { unmount } = renderHook(() => usePollBalances(user, setFriends));

    vi.advanceTimersByTime(4000);
    await act(async () => {});

    expect(mockApiPost).toHaveBeenCalledTimes(2);
    expect(consoleErrorSpy).toHaveBeenCalledTimes(2);
    expect(consoleErrorSpy).toHaveBeenCalledWith(
      "Error fetching updated friend balances:",
      expect.any(Error)
    );
    expect(setFriends).not.toHaveBeenCalled();

    unmount();
    vi.advanceTimersByTime(20000);
    await act(async () => {});
    expect(mockApiPost).toHaveBeenCalledTimes(2);

    consoleErrorSpy.mockRestore();
  });

  it("calls the cleanup when the user id changes", async () => {
    mockApiPost.mockResolvedValue({ data: [] });

    const { rerender } = renderHook(({ userId }) => usePollBalances({ _id: userId }, setFriends), {
      initialProps: { userId: "u1" },
    });

    rerender({ userId: "u2" });

    vi.advanceTimersByTime(2000);
    await act(async () => {});

    expect(mockApiPost).toHaveBeenCalledWith(
      expect.stringContaining("/user/get-updated-friend-balances"),
      { userId: "u2" }
    );
  });
});
