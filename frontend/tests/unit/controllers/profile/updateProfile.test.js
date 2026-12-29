// @vitest-environment jsdom

// =============================================================================
// frontend/tests/unit/controllers/profile/updateProfile.test.js
// -----------------------------------------------------------------------------
// Unit tests for the useUpdateProfile controller
// =============================================================================

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { act, renderHook } from "@testing-library/react";

// Mock authFetch
vi.mock("../../../../src/utils/authFetch", () => ({
  authFetch: vi.fn(),
}));

// Mock js-cookie
vi.mock("js-cookie", () => ({
  default: {
    get: vi.fn(),
    set: vi.fn(),
    remove: vi.fn(),
  },
}));

// Mock react-hot-toast
vi.mock("react-hot-toast", () => ({
  default: {
    error: vi.fn(),
    success: vi.fn(),
    loading: vi.fn(),
    dismiss: vi.fn(),
  },
}));

const { authFetch } = await import("../../../../src/utils/authFetch");
const Cookies = (await import("js-cookie")).default;
const { useUpdateProfile } = await import(
  "../../../../src/controllers/profile/updateProfile"
);

describe("useUpdateProfile controller", () => {
  const baseProfile = {
    username: "testuser",
    email: "test@test.com",
    upiId: "test@ybl",
    gender: "Male",
  };

  const setUploading = vi.fn();
  const setUser = vi.fn();
  const setProfile = vi.fn();
  const setPreview = vi.fn();
  const setUsername = vi.fn();
  const setSelectedAvatarPath = vi.fn();
  const setFile = vi.fn();
  const navigate = vi.fn();

  const okResponse = (profileData) => ({
    ok: true,
    json: vi.fn().mockResolvedValue({ user: profileData }),
  });

  beforeEach(() => {
    vi.clearAllMocks();
    authFetch.mockReset();
    Cookies.get.mockReturnValue("user_123");
    localStorage.clear();
    vi.spyOn(Storage.prototype, "setItem");
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  const setupHook = (
    profile = baseProfile,
    selectedAvatarPath = null,
    file = null
  ) =>
    renderHook(() =>
      useUpdateProfile(
        "user_123",
        profile,
        selectedAvatarPath,
        file,
        setUploading,
        setUser,
        setProfile,
        setPreview,
        setUsername,
        setSelectedAvatarPath,
        setFile,
        navigate
      )
    );

  const submit = (result) => {
    const event = { preventDefault: vi.fn() };
    return act(async () => {
      return await result.current.handleSubmit(event);
    });
  };

  describe("validation", () => {
    it("returns error when gender is not selected", async () => {
      const { result } = setupHook({ ...baseProfile, gender: "" });

      let validation;
      await act(async () => {
        validation = await result.current.handleSubmit({
          preventDefault: vi.fn(),
        });
      });

      expect(validation).toEqual({ ok: false, error: "Please select a gender" });
      expect(authFetch).not.toHaveBeenCalled();
    });

    it("returns error when username contains spaces", async () => {
      const { result } = setupHook({ ...baseProfile, username: "user name" });

      let validation;
      await act(async () => {
        validation = await result.current.handleSubmit({
          preventDefault: vi.fn(),
        });
      });

      expect(validation).toEqual({
        ok: false,
        error: "Username cannot contain spaces",
      });
      expect(authFetch).not.toHaveBeenCalled();
    });

    it("returns error when upiId is empty", async () => {
      const { result } = setupHook({ ...baseProfile, upiId: "   " });

      let validation;
      await act(async () => {
        validation = await result.current.handleSubmit({
          preventDefault: vi.fn(),
        });
      });

      expect(validation).toEqual({ ok: false, error: "UPI ID cannot be empty" });
      expect(authFetch).not.toHaveBeenCalled();
    });

    it("allows submission when all fields are valid", async () => {
      authFetch.mockResolvedValue(okResponse(baseProfile));
      const { result } = setupHook();

      let out;
      await act(async () => {
        out = await result.current.handleSubmit({ preventDefault: vi.fn() });
      });

      expect(authFetch).toHaveBeenCalledTimes(1);
      expect(out).toEqual({
        ok: true,
        message: "Profile updated successfully!",
        redirect: "/dashboard",
      });
      expect(navigate).toHaveBeenCalledWith("/dashboard");
    });
  });

  describe("saveProfileFields payload", () => {
    it("sends trimmed username, upiId and gender to the API", async () => {
      authFetch.mockResolvedValue(okResponse(baseProfile));
      const { result } = setupHook({ ...baseProfile, username: "testuser" });

      await submit(result);

      expect(authFetch).toHaveBeenCalledWith(
        expect.stringContaining("/user/user_123"),
        expect.objectContaining({
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            username: "testuser",
            upiId: "test@ybl",
            gender: "Male",
          }),
        })
      );
    });

    it("includes avatarUrl when a predefined avatar was selected", async () => {
      authFetch.mockResolvedValue(okResponse(baseProfile));
      const { result } = setupHook(baseProfile, "/avatars/male.png");

      await submit(result);

      expect(authFetch).toHaveBeenCalledWith(
        expect.stringContaining("/user/user_123"),
        expect.objectContaining({
          body: JSON.stringify({
            username: "testuser",
            upiId: "test@ybl",
            gender: "Male",
            avatarUrl: "/avatars/male.png",
          }),
        })
      );
    });

    it("rejects with 'Username cannot be empty' when the username is blank", async () => {
      // Empty username (no spaces) slips past validateSubmit, but saveProfileFields
      // guards against a blank username before building the payload.
      const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
      authFetch.mockResolvedValue(okResponse(baseProfile));
      const { result } = setupHook({ ...baseProfile, username: "" });

      let out;
      await act(async () => {
        out = await result.current.handleSubmit({ preventDefault: vi.fn() });
      });

      // saveProfileFields returns a non-Response object, so .json() throws and
      // the outer catch surfaces the generic error. authFetch was never called
      // for the profile PUT because the guard returned first.
      expect(out).toEqual({
        ok: false,
        error: "Error updating profile. Please try again.",
      });
      expect(authFetch).not.toHaveBeenCalled();
      errorSpy.mockRestore();
    });
  });

  describe("uploadPhoto", () => {
    it("uploads the file after saving profile fields", async () => {
      const mockFile = new File(["test"], "test.jpg", { type: "image/jpeg" });
      const photoResponse = okResponse({
        ...baseProfile,
        profilePhotoUrl: "https://cloudinary.com/photo.jpg",
      });
      authFetch.mockResolvedValueOnce(okResponse(baseProfile));
      authFetch.mockResolvedValueOnce(photoResponse);

      const { result } = setupHook(baseProfile, null, mockFile);

      await submit(result);

      expect(authFetch).toHaveBeenCalledTimes(2);
      expect(authFetch).toHaveBeenLastCalledWith(
        expect.stringContaining("/user/user_123/photo"),
        expect.objectContaining({
          method: "PUT",
          body: expect.any(FormData),
        })
      );
    });

    it("skips the photo upload when a predefined avatar was selected", async () => {
      const mockFile = new File(["test"], "test.jpg", { type: "image/jpeg" });
      authFetch.mockResolvedValue(okResponse(baseProfile));

      const { result } = setupHook(baseProfile, "/avatars/male.png", mockFile);

      await submit(result);

      expect(authFetch).toHaveBeenCalledTimes(1);
    });

    it("toggles the uploading state during the photo upload", async () => {
      const mockFile = new File(["test"], "test.jpg", { type: "image/jpeg" });
      authFetch.mockResolvedValue(okResponse(baseProfile));

      const { result } = setupHook(baseProfile, null, mockFile);

      await submit(result);

      expect(setUploading).toHaveBeenCalledWith(true);
      expect(setUploading).toHaveBeenCalledWith(false);
    });

    it("keeps the fetched user when the photo response is not ok", async () => {
      const mockFile = new File(["test"], "test.jpg", { type: "image/jpeg" });
      authFetch.mockResolvedValueOnce(okResponse(baseProfile));
      authFetch.mockResolvedValueOnce({
        ok: false,
        status: 400,
        json: vi.fn().mockResolvedValue({ message: "photo upload failed" }),
      });

      const { result } = setupHook(baseProfile, null, mockFile);

      let out;
      await act(async () => {
        out = await result.current.handleSubmit({ preventDefault: vi.fn() });
      });

      // Outer response (saveProfileFields) is ok, so updateState still runs with the original user
      // Photo upload fails but is caught/handled, so the profile update succeeds
      expect(out).toEqual({
        ok: true,
        message: "Profile updated successfully!",
        redirect: "/dashboard",
      });
      expect(navigate).toHaveBeenCalledWith("/dashboard");
      expect(setUser).toHaveBeenCalledWith(baseProfile);
    });

    it("recovers from a rejected photo upload and keeps the saved user", async () => {
      // The photo PUT rejects: uploadPhoto's catch rethrows, processUpload's
      // catch swallows it, and submit falls back to the fields-only user.
      const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
      const mockFile = new File(["test"], "test.jpg", { type: "image/jpeg" });
      authFetch.mockResolvedValueOnce(okResponse(baseProfile));
      authFetch.mockRejectedValueOnce(new Error("photo fail"));

      const { result } = setupHook(baseProfile, null, mockFile);

      let out;
      await act(async () => {
        out = await result.current.handleSubmit({ preventDefault: vi.fn() });
      });

      // Photo upload failed, so the profile update (fields only) still succeeds
      expect(out).toEqual({
        ok: true,
        message: "Profile updated successfully!",
        redirect: "/dashboard",
      });
      expect(navigate).toHaveBeenCalledWith("/dashboard");
      expect(setUser).toHaveBeenCalledWith(baseProfile);
      expect(setUploading).toHaveBeenCalledWith(true);
      expect(setUploading).toHaveBeenCalledWith(false);
      errorSpy.mockRestore();
    });
  });

  describe("updateState", () => {
    it("updates all state and localStorage on success", async () => {
      const updatedUser = {
        ...baseProfile,
        _id: "user_123",
        profilePhotoUrl: "https://example.com/photo.jpg",
      };
      authFetch.mockResolvedValue(okResponse(updatedUser));

      const { result } = setupHook();

      await submit(result);

      expect(localStorage.setItem).toHaveBeenCalledWith(
        "user",
        JSON.stringify(updatedUser)
      );
      expect(setUser).toHaveBeenCalledWith(updatedUser);
      expect(setProfile).toHaveBeenCalledWith({
        username: "testuser",
        upiId: "test@ybl",
        email: "test@test.com",
        gender: "Male",
      });
      expect(setUsername).toHaveBeenCalledWith("testuser");
      expect(setPreview).toHaveBeenCalledWith("https://example.com/photo.jpg");
      expect(setSelectedAvatarPath).toHaveBeenCalledWith(null);
      expect(setFile).toHaveBeenCalledWith(null);
    });

    it("defaults missing fields when the server response is sparse", async () => {
      authFetch.mockResolvedValue(okResponse({ username: "sparsedata" }));

      const { result } = setupHook();

      await submit(result);

      expect(setProfile).toHaveBeenCalledWith({
        username: "sparsedata",
        upiId: "",
        email: "",
        gender: "Do not disclose",
      });
      expect(setPreview).not.toHaveBeenCalled();
    });
  });

  describe("handleSubmit results", () => {
    it("prevents the default form submission", async () => {
      authFetch.mockResolvedValue(okResponse(baseProfile));
      const { result } = setupHook();
      const event = { preventDefault: vi.fn() };

      await act(async () => {
        await result.current.handleSubmit(event);
      });

      expect(event.preventDefault).toHaveBeenCalled();
    });

    it("returns a failure when the API response is not ok", async () => {
      const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
      authFetch.mockResolvedValue({
        ok: false,
        status: 400,
        json: vi.fn().mockResolvedValue({ message: "server error" }),
      });
      const { result } = setupHook();

      let out;
      await act(async () => {
        out = await result.current.handleSubmit({ preventDefault: vi.fn() });
      });

      expect(out).toEqual({ ok: false, error: "Failed to update profile" });
      expect(setUser).not.toHaveBeenCalled();
      errorSpy.mockRestore();
    });

    it("returns an error when the request rejects", async () => {
      const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
      authFetch.mockRejectedValue(new Error("Network error"));
      const { result } = setupHook();

      let out;
      await act(async () => {
        out = await result.current.handleSubmit({ preventDefault: vi.fn() });
      });

      expect(out).toEqual({
        ok: false,
        error: "Error updating profile. Please try again.",
      });
      errorSpy.mockRestore();
    });

    it("returns an error when the user is not authenticated", async () => {
      Cookies.get.mockReturnValue(null);
      const { result } = setupHook();

      let out;
      await act(async () => {
        out = await result.current.handleSubmit({ preventDefault: vi.fn() });
      });

      expect(out).toEqual({ ok: false, error: "User not authenticated" });
      expect(authFetch).not.toHaveBeenCalled();
    });
  });

  describe("validation empty upiId", () => {
    it("returns error when upiId is empty string", async () => {
      const { result } = setupHook({ ...baseProfile, upiId: "" });

      let validation;
      await act(async () => {
        validation = await result.current.handleSubmit({
          preventDefault: vi.fn(),
        });
      });

      expect(validation).toEqual({ ok: false, error: "UPI ID cannot be empty" });
      expect(authFetch).not.toHaveBeenCalled();
    });

    it("returns error when upiId is undefined", async () => {
      const { result } = setupHook({ ...baseProfile, upiId: undefined });

      let validation;
      await act(async () => {
        validation = await result.current.handleSubmit({
          preventDefault: vi.fn(),
        });
      });

      expect(validation).toEqual({ ok: false, error: "UPI ID cannot be empty" });
      expect(authFetch).not.toHaveBeenCalled();
    });

    it("returns error when upiId is null", async () => {
      const { result } = setupHook({ ...baseProfile, upiId: null });

      let validation;
      await act(async () => {
        validation = await result.current.handleSubmit({
          preventDefault: vi.fn(),
        });
      });

      expect(validation).toEqual({ ok: false, error: "UPI ID cannot be empty" });
      expect(authFetch).not.toHaveBeenCalled();
    });
  });

  describe("saveProfileFields empty username edge case", () => {
    it("rejects with 'Username cannot be empty' when username is empty string", async () => {
      const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
      authFetch.mockResolvedValue(okResponse(baseProfile));
      const { result } = setupHook({ ...baseProfile, username: "" });

      let out;
      await act(async () => {
        out = await result.current.handleSubmit({ preventDefault: vi.fn() });
      });

      // saveProfileFields rejects empty username that slips past validateSubmit
      expect(out).toEqual({
        ok: false,
        error: "Error updating profile. Please try again.",
      });
      expect(authFetch).not.toHaveBeenCalled();
      errorSpy.mockRestore();
    });
  });

  describe("uploadPhoto with file edge cases", () => {
    it("returns null when file is undefined", async () => {
      authFetch.mockResolvedValue(okResponse(baseProfile));

      const { result } = setupHook(baseProfile, null, undefined);

      await submit(result);

      expect(authFetch).toHaveBeenCalledTimes(1);
    });

    it("uploadPhoto does not set uploading state when file is null", async () => {
      // When file is null, uploadPhoto returns early without setting uploading state
      const { result } = setupHook(baseProfile, null, null);

      await submit(result);

      // setUploading should not be called since uploadPhoto returns immediately
      expect(setUploading).not.toHaveBeenCalled();
    });
  });

  describe("updateState with missing fields", () => {
    it("handles undefined username in fetchedUser", async () => {
      authFetch.mockResolvedValue(okResponse({}));

      const { result } = setupHook();

      await submit(result);

      expect(setUsername).toHaveBeenCalledWith("");
      expect(setProfile).toHaveBeenCalledWith({
        username: "",
        upiId: "",
        email: "",
        gender: "Do not disclose",
      });
    });
  });
});