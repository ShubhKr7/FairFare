// @vitest-environment jsdom

import { describe, it, expect, vi } from "vitest";
import { renderHook, act } from "@testing-library/react";

import useAllFriendsStates, {
  useAllFriendsStates as named,
  useUser,
  useFriends,
  useSearchQuery,
} from "../../../../src/hooks/all-friends/useAllFriendsStates";

describe("useAllFriendsStates", () => {
  it("useUser starts with a null user and can set it", () => {
    const { result } = renderHook(() => useUser());

    expect(result.current.user).toBeNull();
    expect(typeof result.current.setUser).toBe("function");

    act(() => result.current.setUser({ _id: "u1" }));
    expect(result.current.user).toEqual({ _id: "u1" });
  });

  it("useFriends starts with an empty list and can set it", () => {
    const { result } = renderHook(() => useFriends());

    expect(result.current.friends).toEqual([]);
    expect(typeof result.current.setFriends).toBe("function");

    const friends = [{ _id: "f1" }];
    act(() => result.current.setFriends(friends));
    expect(result.current.friends).toBe(friends);
  });

  it("useSearchQuery starts empty and can be updated", () => {
    const { result } = renderHook(() => useSearchQuery());

    expect(result.current.searchQuery).toBe("");
    expect(typeof result.current.setSearchQuery).toBe("function");

    act(() => result.current.setSearchQuery("bob"));
    expect(result.current.searchQuery).toBe("bob");
  });

  it("exposes the three sub-hooks together with their initial values", () => {
    const { result } = renderHook(() => useAllFriendsStates());

    expect(result.current).toEqual({
      useUser: { user: null, setUser: expect.any(Function) },
      useFriends: { friends: [], setFriends: expect.any(Function) },
      useSearchQuery: { searchQuery: "", setSearchQuery: expect.any(Function) },
    });
  });

  it("updates each sub-hook independently", () => {
    const { result } = renderHook(() => useAllFriendsStates());

    act(() => result.current.useUser.setUser({ _id: "u1" }));
    act(() => result.current.useFriends.setFriends([{ _id: "f1" }]));
    act(() => result.current.useSearchQuery.setSearchQuery("zeta"));

    expect(result.current.useUser.user).toEqual({ _id: "u1" });
    expect(result.current.useFriends.friends).toEqual([{ _id: "f1" }]);
    expect(result.current.useSearchQuery.searchQuery).toBe("zeta");
  });

  it("the default export is the combined hook", () => {
    expect(useAllFriendsStates).toBe(named);
  });
});
