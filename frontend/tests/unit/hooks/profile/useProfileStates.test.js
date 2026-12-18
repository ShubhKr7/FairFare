// @vitest-environment jsdom

// =============================================================================
// frontend/tests/unit/hooks/profile/useProfileStates.test.js
// -----------------------------------------------------------------------------
// Unit tests for the useProfileStates combined hook
// =============================================================================

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import { useProfileStates, isValidUpi, useProfile } from "../../../../src/hooks/profile/useProfileStates";
import Cookies from "js-cookie";

// Mock js-cookie for useUserId hook
vi.mock("js-cookie", () => ({
  default: {
    get: vi.fn((key) => (key === "id" ? "user_123" : undefined)),
    set: vi.fn(),
    remove: vi.fn(),
  },
}));

describe("useProfileStates hook", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    localStorage.clear();
    // restore the default cookie implementation (clearAllMocks does not
    // reset per-test mockImplementation overrides)
    vi.mocked(Cookies.get).mockImplementation((key) => (key === "id" ? "user_123" : undefined));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("returns all state slices", () => {
    const { result } = renderHook(() => useProfileStates());

    // Check all slices exist
    expect(result.current.useUserId).toBeDefined();
    expect(result.current.useProfile).toBeDefined();
    expect(result.current.useUsernameValidation).toBeDefined();
    expect(result.current.useFileUpload).toBeDefined();
    expect(result.current.useUpiError).toBeDefined();
    expect(result.current.useSignOutConfirm).toBeDefined();
    expect(result.current.useUser).toBeDefined();
  });

  describe("useUserId", () => {
    it("initializes userId from localStorage", () => {
      localStorage.setItem("user", JSON.stringify({ _id: "user_123", username: "bob" }));

      const { result } = renderHook(() => useProfileStates());

      expect(result.current.useUserId.userId).toBe("user_123");
    });

    it("initializes with null when neither localStorage nor the cookie has an id", () => {
      vi.mocked(Cookies.get).mockImplementation((key) => (key === "id" ? undefined : undefined));

      const { result } = renderHook(() => useProfileStates());

      expect(result.current.useUserId.userId).toBeNull();
    });

    it("falls back to the legacy `id` field in localStorage", () => {
      vi.mocked(Cookies.get).mockImplementation(() => undefined);
      localStorage.setItem("user", JSON.stringify({ id: "legacy_456" }));

      const { result } = renderHook(() => useProfileStates());

      expect(result.current.useUserId.userId).toBe("legacy_456");
    });

    it("stays null when the stored user JSON is malformed", () => {
      vi.mocked(Cookies.get).mockImplementation(() => undefined);
      localStorage.setItem("user", "{ not valid json ");

      const { result } = renderHook(() => useProfileStates());

      expect(result.current.useUserId.userId).toBeNull();
    });

    it("updates userId from cookie on mount", async () => {
      const { result } = renderHook(() => useProfileStates());

      // The useEffect runs after render and sets userId from Cookies.get("id")
      await act(async () => {
        // Wait for the effect to complete
      });

      expect(result.current.useUserId.userId).toBe("user_123");
    });

    it("provides setter for userId", () => {
      const { result } = renderHook(() => useProfileStates());

      act(() => {
        result.current.useUserId.setUserId("new_user_456");
      });

      expect(result.current.useUserId.userId).toBe("new_user_456");
    });
  });

  describe("useProfile", () => {
    it("initializes with empty profile", () => {
      const { result } = renderHook(() => useProfileStates());

      expect(result.current.useProfile.profile).toEqual({
        username: "",
        email: "",
        upiId: "",
        gender: "",
      });
      expect(result.current.useProfile.username).toBe("");
    });

    it("provides setters for profile state", () => {
      const { result } = renderHook(() => useProfileStates());

      act(() => {
        result.current.useProfile.setProfile({ username: "test", email: "test@test.com", upiId: "test@upi", gender: "Male" });
        result.current.useProfile.setUsername("testuser");
      });

      expect(result.current.useProfile.profile.username).toBe("test");
      expect(result.current.useProfile.username).toBe("testuser");
    });

    it("merges an initial profile into the defaults at init time", () => {
      const { result } = renderHook(() => useProfile({ email: "preset@test.com", upiId: "preset@ybl" }));

      expect(result.current.profile).toEqual({
        username: "",
        email: "preset@test.com",
        upiId: "preset@ybl",
        gender: "",
      });
      expect(result.current.username).toBe("");
    });

    it("replaces the profile wholesale when setProfile is called", () => {
      const { result } = renderHook(() => useProfileStates());

      act(() => {
        result.current.useProfile.setProfile({ username: "initial" });
      });

      expect(result.current.useProfile.profile.username).toBe("initial");
      expect(result.current.useProfile.profile.email).toBeUndefined();
    });
  });

  describe("useUsernameValidation", () => {
    it("initializes with available username and not checking", () => {
      const { result } = renderHook(() => useProfileStates());

      expect(result.current.useUsernameValidation.isUsernameAvailable).toBe(true);
      expect(result.current.useUsernameValidation.checkingUsername).toBe(false);
      expect(result.current.useUsernameValidation.debouncedQuery).toBe("");
      expect(result.current.useUsernameValidation.controllerRef.current).toBeNull();
    });

    it("provides setters for all validation state", () => {
      const { result } = renderHook(() => useProfileStates());

      act(() => {
        result.current.useUsernameValidation.setIsUsernameAvailable(false);
        result.current.useUsernameValidation.setCheckingUsername(true);
        result.current.useUsernameValidation.setDebouncedQuery("test");
      });

      expect(result.current.useUsernameValidation.isUsernameAvailable).toBe(false);
      expect(result.current.useUsernameValidation.checkingUsername).toBe(true);
      expect(result.current.useUsernameValidation.debouncedQuery).toBe("test");
    });
  });

  describe("useFileUpload", () => {
    it("initializes with null file and preview", () => {
      const { result } = renderHook(() => useProfileStates());

      expect(result.current.useFileUpload.file).toBeNull();
      expect(result.current.useFileUpload.preview).toBeNull();
      expect(result.current.useFileUpload.uploading).toBe(false);
      expect(result.current.useFileUpload.selectedAvatarPath).toBeNull();
      expect(result.current.useFileUpload.isHoveringPhoto).toBe(false);
    });

    it("provides setters for all file upload state", () => {
      const { result } = renderHook(() => useProfileStates());

      act(() => {
        result.current.useFileUpload.setFile({ name: "test.jpg" });
        result.current.useFileUpload.setPreview("data:image/jpg;base64,...");
        result.current.useFileUpload.setUploading(true);
        result.current.useFileUpload.setSelectedAvatarPath("/avatar/male.png");
        result.current.useFileUpload.setIsHoveringPhoto(true);
      });

      expect(result.current.useFileUpload.file).toEqual({ name: "test.jpg" });
      expect(result.current.useFileUpload.preview).toBe("data:image/jpg;base64,...");
      expect(result.current.useFileUpload.uploading).toBe(true);
      expect(result.current.useFileUpload.selectedAvatarPath).toBe("/avatar/male.png");
      expect(result.current.useFileUpload.isHoveringPhoto).toBe(true);
    });
  });

  describe("useUpiError", () => {
    it("initializes with empty error", () => {
      const { result } = renderHook(() => useProfileStates());

      expect(result.current.useUpiError.upiError).toBe("");
    });

    it("provides setter for upiError", () => {
      const { result } = renderHook(() => useProfileStates());

      act(() => {
        result.current.useUpiError.setUpiError("Invalid UPI");
      });

      expect(result.current.useUpiError.upiError).toBe("Invalid UPI");
    });
  });

  describe("useSignOutConfirm", () => {
    it("initializes with modal closed", () => {
      const { result } = renderHook(() => useProfileStates());

      expect(result.current.useSignOutConfirm.showSignOutConfirm).toBe(false);
    });

    it("provides setter for sign out confirm", () => {
      const { result } = renderHook(() => useProfileStates());

      act(() => {
        result.current.useSignOutConfirm.setShowSignOutConfirm(true);
      });

      expect(result.current.useSignOutConfirm.showSignOutConfirm).toBe(true);
    });
  });

  describe("useUser", () => {
    it("initializes with null user", () => {
      const { result } = renderHook(() => useProfileStates());

      expect(result.current.useUser.user).toBeNull();
    });

    it("provides setter for user", () => {
      const { result } = renderHook(() => useProfileStates());

      act(() => {
        result.current.useUser.setUser({ _id: "user_123", username: "bob" });
      });

      expect(result.current.useUser.user).toEqual({ _id: "user_123", username: "bob" });
    });
  });
});

describe("isValidUpi utility", () => {
  it("returns false for empty string", () => {
    expect(isValidUpi("")).toBe(false);
    expect(isValidUpi(null)).toBe(false);
    expect(isValidUpi(undefined)).toBe(false);
  });

  it("returns false for invalid format", () => {
    expect(isValidUpi("invalid")).toBe(false);
    expect(isValidUpi("name@gmail")).toBe(false);
    expect(isValidUpi("@ybl")).toBe(false);
    expect(isValidUpi("name@")).toBe(false);
  });

  it("returns true for valid UPI IDs with known handles", () => {
    expect(isValidUpi("user@ybl")).toBe(true);
    expect(isValidUpi("test@paytm")).toBe(true);
    expect(isValidUpi("john@phonepe")).toBe(true);
    expect(isValidUpi("user@gpay")).toBe(true);
    expect(isValidUpi("name@bhim")).toBe(true);
    expect(isValidUpi("user@oksbi")).toBe(true);
    expect(isValidUpi("name@okhdfc")).toBe(true);
    expect(isValidUpi("user@okicici")).toBe(true);
    expect(isValidUpi("test@okaxis")).toBe(true);
    expect(isValidUpi("name@okkotak")).toBe(true);
    expect(isValidUpi("user@hdfc")).toBe(true);
    expect(isValidUpi("name@sbi")).toBe(true);
    expect(isValidUpi("test@icici")).toBe(true);
    expect(isValidUpi("user@axis")).toBe(true);
    expect(isValidUpi("name@kotak")).toBe(true);
  });

  it("returns false for unknown handles", () => {
    expect(isValidUpi("user@unknown")).toBe(false);
    expect(isValidUpi("name@gmail")).toBe(false);
    expect(isValidUpi("test@yahoo")).toBe(false);
    expect(isValidUpi("user@custom")).toBe(false);
  });

  it("is case insensitive for handles", () => {
    expect(isValidUpi("user@YBL")).toBe(true);
    expect(isValidUpi("test@Paytm")).toBe(true);
    expect(isValidUpi("name@PHONEPE")).toBe(true);
  });

  it("handles dots, underscores, hyphens in username part", () => {
    expect(isValidUpi("user.name@ybl")).toBe(true);
    expect(isValidUpi("user_name@paytm")).toBe(true);
    expect(isValidUpi("user-name@phonepe")).toBe(true);
    expect(isValidUpi("user.name_123-test@gpay")).toBe(true);
  });
});