// @vitest-environment jsdom

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";

const mockApiGet = vi.fn();
vi.mock("../../../../src/utils/api", () => ({
  __esModule: true,
  default: {
    get: (...args) => mockApiGet(...args),
  },
}));

const mockCookiesGet = vi.fn();
vi.mock("js-cookie", () => ({
  __esModule: true,
  default: {
    get: (...args) => mockCookiesGet(...args),
  },
}));

import { useSyncUser } from "../../../../src/controllers/all-friends/syncUser";

function flushMicrotasks() {
  return new Promise((resolve) => setImmediate(resolve));
}

describe("useSyncUser", () => {
  let setUser;
  let fetchedUser;

  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    setUser = vi.fn();
    fetchedUser = { _id: "u1", username: "server-user", updatedAt: "2024-01-02T00:00:00Z" };
  });

  afterEach(() => {
    localStorage.clear();
  });

  it("skips refetching when the server copy is not newer", async () => {
    const user = { _id: "u1", username: "alice", updatedAt: "2024-01-02T00:00:00Z" };
    mockCookiesGet.mockReturnValue("u1");
    mockApiGet.mockImplementation((url) =>
      url.includes("last-updated-at")
        ? Promise.resolve({
            data: { lastUpdatedAt: "2024-01-02T00:00:00Z" },
          })
        : Promise.reject(new Error("should not be called"))
    );

    await act(async () => {
      renderHook(() => useSyncUser(user, setUser));
      await flushMicrotasks();
    });

    expect(mockApiGet).toHaveBeenCalledTimes(1);
    expect(mockApiGet).toHaveBeenCalledWith(expect.stringContaining("/user/last-updated-at/u1"));
    expect(setUser).not.toHaveBeenCalled();
    expect(localStorage.getItem("user")).toBeNull();
  });

  it("refetches and persists the user when the server copy is newer", async () => {
    const user = { _id: "u1", username: "alice", updatedAt: "2023-01-01T00:00:00Z" };
    mockCookiesGet.mockReturnValue("u1");
    mockApiGet.mockImplementation((url) =>
      url.includes("last-updated-at")
        ? Promise.resolve({
            data: { lastUpdatedAt: "2024-01-02T00:00:00Z" },
          })
        : Promise.resolve({ status: 200, data: { user: fetchedUser } })
    );

    await act(async () => {
      renderHook(() => useSyncUser(user, setUser));
      await flushMicrotasks();
    });

    expect(mockApiGet).toHaveBeenNthCalledWith(2, expect.stringContaining("/user/u1"));
    expect(setUser).toHaveBeenCalledWith(fetchedUser);
    expect(localStorage.getItem("user")).toBe(JSON.stringify(fetchedUser));
  });

  it("does not update state when the refetch is not a 200", async () => {
    const user = { _id: "u1", username: "alice", updatedAt: "2023-01-01T00:00:00Z" };
    mockCookiesGet.mockReturnValue("u1");
    mockApiGet.mockImplementation((url) =>
      url.includes("last-updated-at")
        ? Promise.resolve({
            data: { lastUpdatedAt: "2024-01-02T00:00:00Z" },
          })
        : Promise.resolve({ status: 404, data: {} })
    );

    await act(async () => {
      renderHook(() => useSyncUser(user, setUser));
      await flushMicrotasks();
    });

    expect(setUser).not.toHaveBeenCalled();
    expect(localStorage.getItem("user")).toBeNull();
  });

  it("fetches the user directly when no user is in state, and persists it", async () => {
    mockCookiesGet.mockReturnValue("u1");
    mockApiGet.mockResolvedValue({ status: 200, data: { user: fetchedUser } });

    await act(async () => {
      renderHook(() => useSyncUser(null, setUser));
      await flushMicrotasks();
    });

    expect(mockApiGet).toHaveBeenCalledTimes(1);
    expect(mockApiGet).toHaveBeenCalledWith(expect.stringContaining("/user/u1"));
    expect(setUser).toHaveBeenCalledWith(fetchedUser);
    expect(localStorage.getItem("user")).toBe(JSON.stringify(fetchedUser));
  });

  it("does not update state on the no-user path when the fetch is not a 200", async () => {
    mockCookiesGet.mockReturnValue("u1");
    mockApiGet.mockResolvedValue({ status: 500, data: {} });

    await act(async () => {
      renderHook(() => useSyncUser(null, setUser));
      await flushMicrotasks();
    });

    expect(setUser).not.toHaveBeenCalled();
  });

  it("logs an error when the fetch fails", async () => {
    const user = { _id: "u1", username: "alice", updatedAt: "2023-01-01T00:00:00Z" };
    mockCookiesGet.mockReturnValue("u1");
    mockApiGet.mockRejectedValue(new Error("network down"));
    const consoleErrorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    await act(async () => {
      renderHook(() => useSyncUser(user, setUser));
      await flushMicrotasks();
    });

    expect(consoleErrorSpy).toHaveBeenCalledWith("Error fetching user:", expect.any(Error));
    expect(setUser).not.toHaveBeenCalled();

    consoleErrorSpy.mockRestore();
  });
});
