// @vitest-environment jsdom

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";

const mockGetDashboardSnapshot = vi.fn();

vi.mock("../../../../src/utils/dashboardCache", () => ({
  getDashboardSnapshot: (...args) => mockGetDashboardSnapshot(...args),
}));

const mockCookiesGet = vi.fn();
vi.mock("js-cookie", () => ({
  __esModule: true,
  default: {
    get: (...args) => mockCookiesGet(...args),
  },
}));

import { useLoadUser } from "../../../../src/controllers/all-friends/loadUser";

function flushMicrotasks() {
  return new Promise((resolve) => setImmediate(resolve));
}

describe("useLoadUser", () => {
  let setUser;
  let setFriends;

  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    setUser = vi.fn();
    setFriends = vi.fn();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it("does nothing when there is no stored user and no id cookie", async () => {
    mockGetDashboardSnapshot.mockResolvedValue({ _id: "u1", username: "alice" });

    await act(async () => {
      renderHook(() => useLoadUser(setUser, setFriends));
      await flushMicrotasks();
    });

    expect(setUser).not.toHaveBeenCalled();
    expect(setFriends).not.toHaveBeenCalled();
    expect(mockGetDashboardSnapshot).not.toHaveBeenCalled();
  });

  it("seeds state from localStorage when no id cookie is present", async () => {
    const stored = { _id: "u1", username: "alice", friends: [{ _id: "f1" }] };
    localStorage.setItem("user", JSON.stringify(stored));
    mockCookiesGet.mockReturnValue(undefined);

    await act(async () => {
      renderHook(() => useLoadUser(setUser, setFriends));
      await flushMicrotasks();
    });

    expect(setUser).toHaveBeenCalledWith(stored);
    expect(setFriends).toHaveBeenCalledWith(stored.friends);
    expect(mockGetDashboardSnapshot).not.toHaveBeenCalled();
  });

  it("uses the dashboard snapshot when it is available", async () => {
    localStorage.setItem("user", JSON.stringify({ _id: "u1", username: "old" }));
    mockCookiesGet.mockReturnValue("u1");
    const snapshot = { _id: "u1", username: "fresh", friends: [{ _id: "f1" }] };
    mockGetDashboardSnapshot.mockResolvedValue(snapshot);

    await act(async () => {
      renderHook(() => useLoadUser(setUser, setFriends));
      await flushMicrotasks();
    });

    expect(mockGetDashboardSnapshot).toHaveBeenCalledWith("u1");
    expect(setUser).toHaveBeenCalledWith(snapshot);
    expect(setFriends).toHaveBeenCalledWith(snapshot.friends);
  });

  it("falls back to the stored user when the snapshot is missing", async () => {
    const stored = { _id: "u1", username: "stored" };
    localStorage.setItem("user", JSON.stringify(stored));
    mockCookiesGet.mockReturnValue("u1");
    mockGetDashboardSnapshot.mockResolvedValue(undefined);

    await act(async () => {
      renderHook(() => useLoadUser(setUser, setFriends));
      await flushMicrotasks();
    });

    expect(setUser).toHaveBeenCalledWith(stored);
    // stored user has no `friends` key → `parsedUser.friends || []`
    expect(setFriends).toHaveBeenCalledWith([]);
  });

  it("ignores stale results after the effect has cleaned up", async () => {
    localStorage.setItem("user", JSON.stringify({ _id: "u1", username: "alice" }));
    mockCookiesGet.mockReturnValue("u1");
    let resolveSnapshot;
    mockGetDashboardSnapshot.mockReturnValue(
      new Promise((resolve) => {
        resolveSnapshot = resolve;
      })
    );

    const { unmount } = renderHook(() => useLoadUser(setUser, setFriends));
    unmount(); // cleanup flips active to false before the snapshot resolves

    await act(async () => {
      resolveSnapshot({ _id: "u1", username: "late", friends: [] });
      await flushMicrotasks();
    });

    expect(setUser).not.toHaveBeenCalled();
    expect(setFriends).not.toHaveBeenCalled();
  });

  it("logs an error when reading the cached user throws", async () => {
    localStorage.setItem("user", "not-valid-json");
    mockCookiesGet.mockReturnValue(undefined);
    const consoleErrorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    await act(async () => {
      renderHook(() => useLoadUser(setUser, setFriends));
      await flushMicrotasks();
    });

    expect(consoleErrorSpy).toHaveBeenCalledWith(
      "Could not load cached friends:",
      expect.any(Error)
    );
    expect(setUser).not.toHaveBeenCalled();

    consoleErrorSpy.mockRestore();
  });
});
