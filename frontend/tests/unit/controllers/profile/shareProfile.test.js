// @vitest-environment jsdom

// =============================================================================
// frontend/tests/unit/controllers/profile/shareProfile.test.js
// -----------------------------------------------------------------------------
// Unit tests for the useShareProfile controller
// =============================================================================

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { act, renderHook } from "@testing-library/react";

// Mock js-cookie
vi.mock("js-cookie", () => ({
  default: {
    get: vi.fn(),
    set: vi.fn(),
    remove: vi.fn(),
  },
}));

const Cookies = (await import("js-cookie")).default;
const { useShareProfile } = await import("../../../../src/controllers/profile/shareProfile");

const user = {
  _id: "user_123",
  username: "testuser",
  email: "test@test.com",
};

describe("useShareProfile controller", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    Cookies.get.mockReturnValue("user_123");
    window.alert = vi.fn();
  });

  afterEach(() => {
    delete window.alert;
  });

  describe("Web Share API available", () => {
    it("shares the profile message via navigator.share", async () => {
      navigator.share = vi.fn().mockResolvedValue(undefined);
      const { result } = renderHook(() => useShareProfile(user));

      let out;
      await act(async () => {
        out = await result.current.handleShareProfile();
      });

      expect(navigator.share).toHaveBeenCalledTimes(1);
      const shared = navigator.share.mock.calls[0][0];
      expect(shared.title).toBe("Check out my FairFare profile!");
      expect(shared.text).toContain(
        "https://fairfare-beta.vercel.app/public-profile/user_123"
      );
      expect(shared.text).toContain("testuser");
      expect(out).toEqual({ ok: true });
      delete navigator.share;
    });

    it("reports a sharing error when navigator.share rejects", async () => {
      const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
      navigator.share = vi.fn().mockRejectedValue(new Error("cancelled"));
      const { result } = renderHook(() => useShareProfile(user));

      let out;
      await act(async () => {
        out = await result.current.handleShareProfile();
      });

      expect(out).toEqual({ ok: false, error: "Sharing failed" });
      expect(errorSpy).toHaveBeenCalled();
      errorSpy.mockRestore();
      delete navigator.share;
    });
  });

  describe("clipboard fallback (no navigator.share)", () => {
    beforeEach(() => {
      delete navigator.share;
      navigator.clipboard = { writeText: vi.fn().mockResolvedValue(undefined) };
    });

    afterEach(() => {
      delete navigator.clipboard;
    });

    it("copies the profile link to the clipboard and alerts", async () => {
      const { result } = renderHook(() => useShareProfile(user));

      let out;
      await act(async () => {
        out = await result.current.handleShareProfile();
      });

      expect(navigator.clipboard.writeText).toHaveBeenCalledWith(
        "https://fairfare-beta.vercel.app/public-profile/user_123"
      );
      expect(window.alert).toHaveBeenCalledWith("Link copied to clipboard!");
      expect(out).toEqual({ ok: true });
    });

    it("falls back to document.execCommand when clipboard.writeText rejects", async () => {
      navigator.clipboard.writeText.mockRejectedValue(new Error("denied"));
      const execCommand = vi.fn().mockReturnValue(true);
      document.execCommand = execCommand;

      const { result } = renderHook(() => useShareProfile(user));

      let out;
      await act(async () => {
        out = await result.current.handleShareProfile();
      });

      expect(execCommand).toHaveBeenCalledWith("copy");
      expect(window.alert).toHaveBeenCalledWith("Link copied to clipboard!");
      expect(out).toEqual({ ok: true });
      delete document.execCommand;
    });
  });

  describe("no username", () => {
    it("still builds a share message for an anonymous user object", async () => {
      navigator.share = vi.fn().mockResolvedValue(undefined);
      const { result } = renderHook(() => useShareProfile(null));

      let out;
      await act(async () => {
        out = await result.current.handleShareProfile();
      });

      expect(out).toEqual({ ok: true });
      const shared = navigator.share.mock.calls[0][0];
      expect(shared.text).toContain("https://fairfare-beta.vercel.app/public-profile/user_123");
      delete navigator.share;
    });
  });
});
