import { renderHook } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { useFetchUser } from "../../../../src/controllers/public-profile/data-fetching";
import api from "../../../../src/utils/api";

vi.mock("../../../../src/utils/api");

describe("useFetchUser", () => {
  const deps = {
    userId: "user1",
    currentUserId: "me",
    setLoading: vi.fn(),
    setFriendId: vi.fn(),
    setEmail: vi.fn(),
    setUsername: vi.fn(),
    setProfilePhotoUrl: vi.fn(),
    setHasError: vi.fn(),
    setIsFriend: vi.fn(),
    setRequestSent: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("fetchUser should fetch public profile and update state on success", async () => {
    const mockUser = {
      _id: "user1",
      email: "test@test.com",
      username: "tester",
      profilePhotoUrl: "url",
      friends: [{ friend: { _id: "me" } }],
    };

    vi.mocked(api.get).mockResolvedValueOnce({
      status: 200,
      data: { user: mockUser },
    });

    // For pending request check
    vi.mocked(api.get).mockResolvedValueOnce({
      data: { pending: true },
    });

    const { result } = renderHook(() => useFetchUser(deps));
    await result.current.fetchUser();

    expect(deps.setLoading).toHaveBeenCalledWith(true);
    expect(deps.setFriendId).toHaveBeenCalledWith("user1");
    expect(deps.setEmail).toHaveBeenCalledWith("test@test.com");
    expect(deps.setIsFriend).toHaveBeenCalledWith(true);
    expect(deps.setRequestSent).toHaveBeenCalledWith(true);
    expect(deps.setLoading).toHaveBeenCalledWith(false);
  });

  it("fetchUser should handle self profile", async () => {
    const selfDeps = { ...deps, currentUserId: "user1" };
    const mockUser = {
      _id: "user1",
      email: "me@me.com",
      username: "me",
      friends: [],
    };

    vi.mocked(api.get).mockResolvedValueOnce({
      status: 200,
      data: { user: mockUser },
    });

    const { result } = renderHook(() => useFetchUser(selfDeps));
    await result.current.fetchUser();

    expect(selfDeps.setIsFriend).toHaveBeenCalledWith(true);
  });

  it("fetchUser should handle 404 or non-200 status", async () => {
    vi.mocked(api.get).mockResolvedValueOnce({ status: 404 });

    const { result } = renderHook(() => useFetchUser(deps));
    await result.current.fetchUser();

    expect(deps.setHasError).toHaveBeenCalledWith(true);
    expect(deps.setLoading).toHaveBeenCalledWith(false);
  });

  it("fetchUser should handle API errors", async () => {
    vi.mocked(api.get).mockRejectedValueOnce(new Error("API Error"));

    const { result } = renderHook(() => useFetchUser(deps));
    await result.current.fetchUser();

    expect(deps.setHasError).toHaveBeenCalledWith(true);
    expect(deps.setLoading).toHaveBeenCalledWith(false);
  });

  it("fetchUser should handle friend request status error gracefully", async () => {
    vi.mocked(api.get).mockResolvedValueOnce({
      status: 200,
      data: { user: { _id: "user1", friends: [] } },
    });
    vi.mocked(api.get).mockRejectedValueOnce(new Error("Status Error"));

    const { result } = renderHook(() => useFetchUser(deps));
    await result.current.fetchUser();

    expect(deps.setHasError).not.toHaveBeenCalledWith(true);
    expect(deps.setRequestSent).not.toHaveBeenCalled();
  });
});
