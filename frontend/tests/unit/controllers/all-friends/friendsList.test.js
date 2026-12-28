import { describe, it, expect } from "vitest";
import { renderHook } from "@testing-library/react";

import { useFriendsList } from "../../../../src/controllers/all-friends/friendsList";

const friends = [
  { _id: "1", balance: 0, friend: { _id: "f1", username: "zeta" } },
  { _id: "2", balance: 42, friend: { _id: "f2", username: "bob" } },
  { _id: "3", balance: 100, friend: { _id: "f3", username: "carol" } },
  { _id: "4", balance: 0, friend: { _id: "f4", username: "alpha" } },
  { _id: "5", balance: -7, friend: { _id: "f5", username: "dave" } },
  { _id: "6", balance: 0, friend: { _id: "f6" } }, // no username
  { _id: "7", balance: 0, friend: { _id: "f7", username: "" } }, // empty username
];
const friendless = { _id: "8", balance: 0 }; // no friend object at all

describe("useFriendsList", () => {
  it("returns all matching friends: non-zero balances first (descending), then zero balances alphabetically", () => {
    const { result } = renderHook(() => useFriendsList(friends, ""));

    // f6 is dropped: without a username the filter predicate short-circuits
    // to undefined, even for an empty query.
    // Among zero-balance friends the empty username (f7) sorts first.
    expect(result.current.sortedFriends.map((f) => f._id)).toEqual([
      "3", // 100
      "2", // 42
      "5", // -7 (non-zero, last)
      "7", // "" (empty username)
      "4", // alpha
      "1", // zeta
    ]);
  });

  it("sorts zero-balance friends alphabetically", () => {
    const { result } = renderHook(() =>
      useFriendsList([friends[3], friends[0]], "")
    );

    // "alpha" (f4) < "zeta" (f1)
    expect(result.current.sortedFriends.map((f) => f._id)).toEqual(["4", "1"]);
  });

  it("filters friends by the search query (case-insensitive)", () => {
    const { result } = renderHook(() => useFriendsList(friends, "BoB"));

    expect(result.current.sortedFriends.map((f) => f._id)).toEqual(["2"]);
  });

  it("drops friends without a username or without a friend object", () => {
    const { result } = renderHook(() =>
      useFriendsList([friends[5], friendless], "a")
    );

    expect(result.current.sortedFriends).toEqual([]);
  });

  it("matches an empty username against the empty query only", () => {
    const empty = renderHook(() => useFriendsList([friends[6]], ""));
    expect(empty.result.current.sortedFriends.map((f) => f._id)).toEqual([
      "7",
    ]);

    const query = renderHook(() => useFriendsList([friends[6]], "a"));
    expect(query.result.current.sortedFriends).toEqual([]);
  });

  it("sorts an empty username before a named zero-balance friend", () => {
    // empty username comes first in filter order, so the named friend is
    // compared against it on the b-side of the comparator
    const { result } = renderHook(() =>
      useFriendsList([friends[6], friends[0]], "")
    );

    expect(result.current.sortedFriends.map((f) => f._id)).toEqual(["7", "1"]);
  });

  it("returns an empty list when nothing matches", () => {
    const { result } = renderHook(() => useFriendsList(friends, "nobody"));

    expect(result.current.sortedFriends).toEqual([]);
  });
});
