// @vitest-environment jsdom

// =============================================================================
// frontend/tests/unit/controllers/profile/validation.test.js
// -----------------------------------------------------------------------------
// Unit tests for the useValidation controller
// =============================================================================

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import { useValidation } from "../../../../src/controllers/profile/validation";

// Mock isValidUpi
vi.mock("../../../../src/hooks/profile/useProfileStates", () => ({
  isValidUpi: vi.fn((vpa) => {
    if (!vpa) return false;
    return /^[a-zA-Z0-9._-]{2,50}@[a-zA-Z0-9]{2,10}$/.test(vpa) && ["ybl", "paytm", "phonepe", "gpay", "bhim", "upi"].includes(vpa.split("@")[1].toLowerCase());
  }),
}));

const { isValidUpi } = await import("../../../../src/hooks/profile/useProfileStates");

describe("useValidation controller", () => {
  const baseProfile = {
    username: "testuser",
    email: "test@test.com",
    upiId: "test@ybl",
    gender: "Male",
  };

  const setProfile = vi.fn();
  const setUsername = vi.fn();
  const setUpiError = vi.fn();
  const setFile = vi.fn();
  const setSelectedAvatarPath = vi.fn();
  const setPreview = vi.fn();
  const file = null;
  const selectedAvatarPath = null;

  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    window.alert = vi.fn();
    isValidUpi.mockClear();
    isValidUpi.mockImplementation((vpa) => {
      if (!vpa) return false;
      return /^[a-zA-Z0-9._-]{2,50}@[a-zA-Z0-9]{2,10}$/.test(vpa) && ["ybl", "paytm", "phonepe", "gpay", "bhim", "upi"].includes(vpa.split("@")[1].toLowerCase());
    });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  const setupHook = (profile = baseProfile) => {
    return renderHook(() => useValidation(
      profile,
      setProfile,
      setUsername,
      setUpiError,
      setFile,
      setSelectedAvatarPath,
      setPreview,
      file,
      selectedAvatarPath
    ));
  };

  describe("handleChange", () => {
    it("updates username and profile when name is username", () => {
      const { result } = setupHook();

      act(() => {
        result.current.handleChange({
          target: { name: "username", value: "newuser" },
        });
      });

      expect(setUsername).toHaveBeenCalledWith("newuser");
      expect(setProfile).toHaveBeenCalledWith({
        ...baseProfile,
        username: "newuser",
      });
    });

    it("removes spaces from username", () => {
      const { result } = setupHook();

      act(() => {
        result.current.handleChange({
          target: { name: "username", value: "new user" },
        });
      });

      expect(setUsername).toHaveBeenCalledWith("newuser");
      expect(setProfile).toHaveBeenCalledWith({
        ...baseProfile,
        username: "newuser",
      });
    });

    it("updates upiId and profile when name is upiId", () => {
      const { result } = setupHook();

      act(() => {
        result.current.handleChange({
          target: { name: "upiId", value: "new@ybl" },
        });
      });

      expect(setUsername).toHaveBeenCalledWith("new@ybl");
      expect(setProfile).toHaveBeenCalledWith({
        ...baseProfile,
        upiId: "new@ybl",
      });
    });

    it("trims spaces from upiId", () => {
      const { result } = setupHook();

      act(() => {
        result.current.handleChange({
          target: { name: "upiId", value: "  new@ybl  " },
        });
      });

      expect(setUsername).toHaveBeenCalledWith("new@ybl");
      expect(setProfile).toHaveBeenCalledWith({
        ...baseProfile,
        upiId: "new@ybl",
      });
    });

    it("sets error when upiId is empty", () => {
      const { result } = setupHook();

      act(() => {
        result.current.handleChange({
          target: { name: "upiId", value: "" },
        });
      });

      expect(setUpiError).toHaveBeenCalledWith("UPI ID cannot be empty");
    });

    it("sets error when upiId is invalid", () => {
      const { result } = setupHook();

      act(() => {
        result.current.handleChange({
          target: { name: "upiId", value: "invalid@email" },
        });
      });

      expect(setUpiError).toHaveBeenCalledWith("Enter a valid UPI ID (e.g. name@ybl, not name@gmail)");
    });

    it("clears error when upiId is valid", () => {
      const { result } = setupHook();

      act(() => {
        result.current.handleChange({
          target: { name: "upiId", value: "valid@ybl" },
        });
      });

      expect(setUpiError).toHaveBeenCalledWith("");
    });

    it("updates other fields (email) without validation", () => {
      const { result } = setupHook();

      act(() => {
        result.current.handleChange({
          target: { name: "email", value: "new@test.com" },
        });
      });

      expect(setProfile).toHaveBeenCalledWith({
        ...baseProfile,
        email: "new@test.com",
      });
      expect(setUpiError).not.toHaveBeenCalled();
    });
  });

  describe("handleGenderChange", () => {
    it("updates gender in profile", () => {
      const { result } = setupHook();

      act(() => {
        result.current.handleGenderChange("Female");
      });

      expect(setProfile).toHaveBeenCalledWith({
        ...baseProfile,
        gender: "Female",
      });
    });

    it("works with any gender value", () => {
      const { result } = setupHook();

      act(() => {
        result.current.handleGenderChange("Do not disclose");
      });

      expect(setProfile).toHaveBeenCalledWith({
        ...baseProfile,
        gender: "Do not disclose",
      });
    });
  });

  describe("validateUpi", () => {
    it("sets error when upiId is empty", () => {
      const { result } = setupHook({ ...baseProfile, upiId: "" });

      act(() => {
        result.current.validateUpi();
      });

      expect(setUpiError).toHaveBeenCalledWith("UPI ID cannot be empty");
    });

    it("sets error when upiId is invalid", () => {
      const { result } = setupHook({ ...baseProfile, upiId: "invalid@email" });

      act(() => {
        result.current.validateUpi();
      });

      expect(setUpiError).toHaveBeenCalledWith("Enter a valid UPI ID (e.g. name@ybl, not name@gmail)");
    });

    it("clears error when upiId is valid", () => {
      const { result } = setupHook({ ...baseProfile, upiId: "valid@ybl" });

      act(() => {
        result.current.validateUpi();
      });

      expect(setUpiError).toHaveBeenCalledWith("");
    });

    it("trims upiId before validation", () => {
      const { result } = setupHook({ ...baseProfile, upiId: "  valid@ybl  " });

      act(() => {
        result.current.validateUpi();
      });

      expect(setUpiError).toHaveBeenCalledWith("");
    });
  });

  describe("handleFileChange", () => {
    it("does nothing when no file selected", () => {
      const { result } = setupHook();

      act(() => {
        result.current.handleFileChange({ target: { files: [] } });
      });

      expect(setFile).not.toHaveBeenCalled();
      expect(setSelectedAvatarPath).not.toHaveBeenCalled();
      expect(setPreview).not.toHaveBeenCalled();
    });

    it("rejects non-image files", () => {
      const { result } = setupHook();

      act(() => {
        result.current.handleFileChange({
          target: {
            files: [{ type: "text/plain", size: 1000 }],
          },
        });
      });

      expect(setFile).not.toHaveBeenCalled();
      // alert is called but we don't test it
    });

    it("rejects files larger than 5MB", () => {
      const { result } = setupHook();

      act(() => {
        result.current.handleFileChange({
          target: {
            files: [{ type: "image/jpeg", size: 6 * 1024 * 1024 }],
          },
        });
      });

      expect(setFile).not.toHaveBeenCalled();
    });

    it("accepts valid image files", () => {
      const { result } = setupHook();

      const mockFile = new File(["test"], "test.jpg", { type: "image/jpeg" });

      act(() => {
        result.current.handleFileChange({
          target: { files: [mockFile] },
        });
      });

      expect(setFile).toHaveBeenCalledWith(mockFile);
      expect(setSelectedAvatarPath).toHaveBeenCalledWith(null);
    });
  });

  describe("handleAvatarSelect", () => {
    it("sets selected avatar path and clears file", () => {
      const { result } = setupHook();

      act(() => {
        result.current.handleAvatarSelect("data:image/png;base64,...", "/avatars/male.png");
      });

      expect(setSelectedAvatarPath).toHaveBeenCalledWith("/avatars/male.png");
      expect(setFile).toHaveBeenCalledWith(null);
      expect(setPreview).toHaveBeenCalledWith("data:image/png;base64,...");
    });
  });
});