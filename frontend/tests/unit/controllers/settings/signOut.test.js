// =============================================================================
// frontend/tests/unit/controllers/settings/signOut.test.js
// -----------------------------------------------------------------------------
// Unit tests for the useSignOut controller (settings scope)
// =============================================================================

// @vitest-environment jsdom

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { act, renderHook } from "@testing-library/react";

vi.mock("axios", () => ({
  default: { post: vi.fn() },
}));

vi.mock("js-cookie", () => ({
  default: {
    get: vi.fn(),
    set: vi.fn(),
    remove: vi.fn(),
  },
}));

vi.mock("../../../../src/utils/dashboardCache", () => ({
  clearDashboardSnapshot: vi.fn().mockResolvedValue(true),
  clearPersonalExpensesCache: vi.fn().mockResolvedValue(true),
  clearFriendExpensesCache: vi.fn().mockResolvedValue(true),
}));

vi.mock("../../../../src/utils/appLock", () => ({
  clearAppLock: vi.fn(),
}));

const axios = (await import("axios")).default;
const Cookies = (await import("js-cookie")).default;
const { clearDashboardSnapshot, clearFriendExpensesCache } = await import("../../../../src/utils/dashboardCache");
const { clearAppLock } = await import("../../../../src/utils/appLock");
const { useSignOut } = await import("../../../../src/controllers/settings/signOut");

describe("useSignOut controller (settings)", () => {
  const setShowSignOutConfirm = vi.fn();
  const navigate = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    localStorage.setItem("user", JSON.stringify({ _id: "user_123" }));
    Cookies.get.mockReturnValue("user_123");
    axios.post.mockResolvedValue({ status: 200 });
    Object.defineProperty(navigator, "onLine", {
      value: true,
      writable: true,
      configurable: true,
    });
  });

  afterEach(() => {
    Object.defineProperty(navigator, "onLine", {
      value: false,
      writable: true,
      configurable: true,
    });
  });

  const setupHook = () =>
    renderHook(() => useSignOut("user_123", setShowSignOutConfirm, navigate));

  describe("handleSignOut (online, FCM token removal succeeds)", () => {
    it("removes the FCM token via axios", async () => {
      const { result } = setupHook();

      let out;
      await act(async () => {
        out = await result.current.handleSignOut();
      });

      expect(axios.post).toHaveBeenCalledWith(
        expect.stringContaining("/user/remove-fcm-token"),
        { userId: "user_123" },
        { headers: { Authorization: "Bearer user_123" } }
      );
      // handleSignOut returns undefined (no explicit return value)
      expect(out).toBeUndefined();
    });

    it("clears the dashboard snapshot, cookies, app lock and localStorage", async () => {
      const { result } = setupHook();

      await act(async () => {
        await result.current.handleSignOut();
      });

      expect(clearDashboardSnapshot).toHaveBeenCalledWith("user_123");
      expect(clearFriendExpensesCache).toHaveBeenCalledWith("user_123");
      expect(Cookies.remove).toHaveBeenCalledWith("id");
      expect(Cookies.remove).toHaveBeenCalledWith("authToken");
      expect(Cookies.remove).toHaveBeenCalledWith("last4");
      expect(clearAppLock).toHaveBeenCalledTimes(1);
      expect(localStorage.getItem("user")).toBeNull();
      expect(navigate).toHaveBeenCalledWith("/");
    });
  });

  describe("handleSignOut (offline)", () => {
    it("skips the FCM call and signs out anyway", async () => {
      Object.defineProperty(navigator, "onLine", {
        value: false,
        writable: true,
        configurable: true,
      });
      const { result } = setupHook();

      let out;
      await act(async () => {
        out = await result.current.handleSignOut();
      });

      expect(axios.post).not.toHaveBeenCalled();
      expect(Cookies.remove).toHaveBeenCalledWith("id");
      expect(navigate).toHaveBeenCalledWith("/");
      // handleSignOut returns undefined (no explicit return value)
      expect(out).toBeUndefined();
    });
  });

  describe("handleSignOut (FCM token removal fails)", () => {
    it("still signs out when the endpoint responds non-200", async () => {
      axios.post.mockResolvedValue({ status: 500 });
      const { result } = setupHook();

      let out;
      await act(async () => {
        out = await result.current.handleSignOut();
      });

      expect(out).toBeUndefined();
      expect(Cookies.remove).toHaveBeenCalledWith("authToken");
      expect(navigate).toHaveBeenCalledWith("/");
    });

    it("still signs out when the endpoint rejects", async () => {
      axios.post.mockRejectedValue(new Error("Network error"));
      const { result } = setupHook();

      let out;
      await act(async () => {
        out = await result.current.handleSignOut();
      });

      expect(out).toBeUndefined();
      expect(Cookies.remove).toHaveBeenCalledWith("authToken");
      expect(navigate).toHaveBeenCalledWith("/");
    });
  });
});
