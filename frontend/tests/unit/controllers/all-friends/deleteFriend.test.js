// @vitest-environment jsdom

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";

const { mockApiPost } = vi.hoisted(() => ({ mockApiPost: vi.fn() }));
vi.mock("../../../../src/utils/api", () => ({
  __esModule: true,
  default: {
    post: (...args) => mockApiPost(...args),
  },
}));

const { mockToastSuccess, mockToastError } = vi.hoisted(() => ({
  mockToastSuccess: vi.fn(),
  mockToastError: vi.fn(),
}));
vi.mock("react-hot-toast", () => {
  const mockToast = { success: mockToastSuccess, error: mockToastError };
  return { __esModule: true, default: mockToast, toast: mockToast };
});

import { useDeleteFriend } from "../../../../src/controllers/all-friends/deleteFriend";

function actAsync(fn) {
  return act(async () => {
    await fn();
  });
}

describe("useDeleteFriend", () => {
  const user = {
    _id: "u1",
    username: "alice",
    friends: [
      { _id: "1", balance: 10, friend: { _id: "f1", username: "bob" } },
      { _id: "2", balance: 0, friend: { _id: "f2", username: "carol" } },
    ],
  };

  const setFriends = vi.fn();
  const setUser = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it("removes the friend from friends, user and localStorage on success", async () => {
    mockApiPost.mockResolvedValue({ status: 200, data: {} });
    const friends = [
      { _id: "1", balance: 10, friend: { _id: "f1", username: "bob" } },
      { _id: "2", balance: 0, friend: { _id: "f2", username: "carol" } },
    ];

    const { result } = renderHook(() => useDeleteFriend(user, setUser, setFriends));
    await actAsync(() => result.current.handleDeleteFriend("f1"));

    expect(mockApiPost).toHaveBeenCalledWith(
      expect.stringContaining("/user/remove-friend"),
      { data: { userId: "u1", friendId: "f1" } }
    );

    // setFriends receives an updater that drops the deleted friend
    expect(setFriends).toHaveBeenCalledTimes(1);
    const updater = setFriends.mock.calls[0][0];
    expect(updater(friends)).toEqual([
      { _id: "2", balance: 0, friend: { _id: "f2", username: "carol" } },
    ]);

    expect(setUser).toHaveBeenCalledWith({
      ...user,
      friends: [user.friends[1]],
    });
    expect(localStorage.getItem("user")).toBe(
      JSON.stringify({ ...user, friends: [user.friends[1]] })
    );
    expect(mockToastSuccess).toHaveBeenCalledWith("Friend removed successfully!");
    expect(mockToastError).not.toHaveBeenCalled();
  });

  it("does not mutate state when the response is not a 200", async () => {
    mockApiPost.mockResolvedValue({ status: 500, data: {} });

    const { result } = renderHook(() => useDeleteFriend(user, setUser, setFriends));
    await actAsync(() => result.current.handleDeleteFriend("f1"));

    expect(setFriends).not.toHaveBeenCalled();
    expect(setUser).not.toHaveBeenCalled();
    expect(mockToastSuccess).not.toHaveBeenCalled();
    expect(mockToastError).not.toHaveBeenCalled();
    expect(localStorage.getItem("user")).toBeNull();
  });

  it("shows a balance error toast when the failure response carries a balance", async () => {
    mockApiPost.mockRejectedValue({
      response: { data: { message: "Settle first", balance: -150 } },
    });
    const consoleErrorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    const { result } = renderHook(() => useDeleteFriend(user, setUser, setFriends));
    await actAsync(() => result.current.handleDeleteFriend("f1"));

    expect(consoleErrorSpy).toHaveBeenCalledWith("Failed to delete friend:", expect.anything());
    expect(mockToastError).toHaveBeenCalledWith("Settle first Current balance: ₹150.00");
    expect(setUser).not.toHaveBeenCalled();

    consoleErrorSpy.mockRestore();
  });

  it("shows the server message without a balance when only a message is present", async () => {
    mockApiPost.mockRejectedValue({
      response: { data: { message: "Friend already removed" } },
    });
    const consoleErrorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    const { result } = renderHook(() => useDeleteFriend(user, setUser, setFriends));
    await actAsync(() => result.current.handleDeleteFriend("f1"));

    expect(mockToastError).toHaveBeenCalledWith("Friend already removed");

    consoleErrorSpy.mockRestore();
  });

  it("falls back to the default message when no error details are present", async () => {
    mockApiPost.mockRejectedValue(new Error("boom"));
    const consoleErrorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    const { result } = renderHook(() => useDeleteFriend(user, setUser, setFriends));
    await actAsync(() => result.current.handleDeleteFriend("f1"));

    expect(mockToastError).toHaveBeenCalledWith("Could not delete friend. Try again.");

    consoleErrorSpy.mockRestore();
  });
});
