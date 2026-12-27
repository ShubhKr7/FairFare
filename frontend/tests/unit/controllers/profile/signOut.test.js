// @vitest-environment jsdom

// =============================================================================
// frontend/tests/unit/controllers/profile/signOut.test.js
// -----------------------------------------------------------------------------
// Unit tests for the useSignOut controller
// =============================================================================

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { act, renderHook } from "@testing-library/react";

// Mock axios
vi.mock("axios", () => ({
  default: { post: vi.fn() },
}));

// Mock js-cookie
vi.mock("js-cookie", () => ({
  default: {
    get: vi.fn(),
    set: vi.fn(),
    remove: vi.fn(),
  },
}));

// Mock the IndexedDB dashboard cache util
vi.mock("../../../../src/utils/dashboardCache", () => ({
  clearDashboardSnapshot: vi.fn().mockResolvedValue(true),
  clearPersonalExpensesCache: vi.fn().mockResolvedValue(true),
  clearFriendExpensesCache: vi.fn().mockResolvedValue(true),
}));

// Mock the app lock util
vi.mock("../../../../src/utils/appLock", () => ({
  clearAppLock: vi.fn(),
}));

const axios = (await import("axios")).default;
const Cookies = (await import("js-cookie")).default;
const { clearDashboardSnapshot, clearFriendExpensesCache } = await import("../../../../src/utils/dashboardCache");
const { clearAppLock } = await import("../../../../src/utils/appLock");
const { useSignOut } = await import("../../../../src/controllers/profile/signOut");

describe("useSignOut controller", () => {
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
    renderHook(() => useSignOut(setShowSignOutConfirm, navigate));

  describe("handleSignOut (online, FCM token removal succeeds)", () => {
    it("removes the FCM token via axios", async () => {
      const { result } = setupHook();

      let out;
      await act(async () => {
        out = await result.current.handleSignOut();
      });

      expect(axios.post).toHaveBeenCalledWith(
        expect.stringContaining("/user/remove-fcm-token"),
        { userId: "user_123" }
      );
      expect(out).toEqual({ ok: true, message: "Signed out successfully" });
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
      expect(out).toEqual({ ok: true, message: "Signed out successfully" });
    });
  });

  describe("handleSignOut (server calls fail — best-effort)", () => {
    it("still signs out locally when the endpoints respond non-200", async () => {
      axios.post.mockResolvedValue({ status: 500 });
      const { result } = setupHook();

      let out;
      await act(async () => {
        out = await result.current.handleSignOut();
      });

      // A server failure never blocks local sign out
      expect(out).toEqual({ ok: true, message: "Signed out successfully" });
      expect(axios.post).toHaveBeenCalledWith(
        expect.stringContaining("/user/logout"),
        {},
        expect.anything()
      );
      expect(Cookies.remove).toHaveBeenCalledWith("id");
      expect(navigate).toHaveBeenCalledWith("/");
    });

    it("still signs out locally when the endpoints reject", async () => {
      axios.post.mockRejectedValue(new Error("Network error"));
      const { result } = setupHook();

      let out;
      await act(async () => {
        out = await result.current.handleSignOut();
      });

      expect(out).toEqual({ ok: true, message: "Signed out successfully" });
      expect(Cookies.remove).toHaveBeenCalledWith("id");
      expect(navigate).toHaveBeenCalledWith("/");
    });
  });

  describe("handleSignOutConfirm", () => {
    it("closes the confirm modal and performs the sign out", async () => {
      const { result } = setupHook();

      let out;
      await act(async () => {
        out = await result.current.handleSignOutConfirm();
      });

      expect(setShowSignOutConfirm).toHaveBeenCalledWith(false);
      // Two server calls: session revoke + FCM token removal
      expect(axios.post).toHaveBeenCalledTimes(2);
      expect(navigate).toHaveBeenCalledWith("/");
      expect(out).toEqual({ ok: true, message: "Signed out successfully" });
    });

    it("signs out locally even when the server responds non-200", async () => {
      axios.post.mockResolvedValue({ status: 500 });
      const { result } = setupHook();

      let out;
      await act(async () => {
        out = await result.current.handleSignOutConfirm();
      });

      expect(setShowSignOutConfirm).toHaveBeenCalledWith(false);
      expect(out).toEqual({ ok: true, message: "Signed out successfully" });
    });
  });

  describe("clearAuth with no userId", () => {
    it("clears auth even when the id cookie is missing", async () => {
      Cookies.get.mockReturnValue(null);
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

      expect(clearDashboardSnapshot).toHaveBeenCalledWith(null);
      expect(clearFriendExpensesCache).toHaveBeenCalledWith(null);
      expect(Cookies.remove).toHaveBeenCalledWith("id");
      expect(navigate).toHaveBeenCalledWith("/");
      expect(out).toEqual({ ok: true, message: "Signed out successfully" });
    });
  });
});
