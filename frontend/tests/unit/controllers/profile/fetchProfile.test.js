// @vitest-environment jsdom

// =============================================================================
// frontend/tests/unit/controllers/profile/fetchProfile.test.js
// -----------------------------------------------------------------------------
// Unit tests for the useFetchProfile controller
// =============================================================================

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import { useFetchProfile } from "../../../../src/controllers/profile/fetchProfile";

// Mock authFetch
vi.mock("../../../../src/utils/authFetch", () => ({
  authFetch: vi.fn(),
}));

const { authFetch } = await import("../../../../src/utils/authFetch");

describe("useFetchProfile controller", () => {
  const userId = "user_123";
  const setUser = vi.fn();
  const setProfile = vi.fn();
  const setPreview = vi.fn();
  const setUsername = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    authFetch.mockReset();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("returns fetchProfile function", () => {
    const { result } = renderHook(() => useFetchProfile(userId, setUser, setProfile, setPreview, setUsername));

    expect(result.current.fetchProfile).toBeDefined();
    expect(typeof result.current.fetchProfile).toBe("function");
  });

  it("does nothing when userId is falsy", async () => {
    const { result } = renderHook(() => useFetchProfile(null, setUser, setProfile, setPreview, setUsername));

    await act(async () => {
      await result.current.fetchProfile();
    });

    expect(authFetch).not.toHaveBeenCalled();
  });

  it("fetches profile and updates state on success", async () => {
    const mockUser = {
      _id: "user_123",
      username: "testuser",
      email: "test@test.com",
      upiId: "test@ybl",
      gender: "Male",
      profilePhotoUrl: "https://example.com/photo.jpg",
    };

    authFetch.mockResolvedValue({
      ok: true,
      json: vi.fn().mockResolvedValue({ user: mockUser }),
    });

    const { result } = renderHook(() => useFetchProfile(userId, setUser, setProfile, setPreview, setUsername));

    await act(async () => {
      await result.current.fetchProfile();
    });

    expect(authFetch).toHaveBeenCalledWith(
      expect.stringContaining("/user/user_123")
    );
    expect(setUser).toHaveBeenCalledWith(mockUser);
    expect(setProfile).toHaveBeenCalledWith(mockUser);
    expect(setPreview).toHaveBeenCalledWith("https://example.com/photo.jpg");
    expect(setUsername).toHaveBeenCalledWith("testuser");
  });

  it("does not set preview when profilePhotoUrl is missing", async () => {
    const mockUser = {
      _id: "user_123",
      username: "testuser",
      email: "test@test.com",
      upiId: "test@ybl",
      gender: "Male",
    };

    authFetch.mockResolvedValue({
      ok: true,
      json: vi.fn().mockResolvedValue({ user: mockUser }),
    });

    const { result } = renderHook(() => useFetchProfile(userId, setUser, setProfile, setPreview, setUsername));

    await act(async () => {
      await result.current.fetchProfile();
    });

    expect(setPreview).not.toHaveBeenCalled();
  });

  it("handles fetch error gracefully", async () => {
    authFetch.mockRejectedValue(new Error("Network error"));

    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    const { result } = renderHook(() => useFetchProfile(userId, setUser, setProfile, setPreview, setUsername));

    await act(async () => {
      await result.current.fetchProfile();
    });

    expect(consoleSpy).toHaveBeenCalledWith("Error fetching user:", expect.any(Error));
    expect(setUser).not.toHaveBeenCalled();
    expect(setProfile).not.toHaveBeenCalled();

    consoleSpy.mockRestore();
  });

  it("handles non-ok response", async () => {
    authFetch.mockResolvedValue({
      ok: false,
      status: 404,
    });

    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    const { result } = renderHook(() => useFetchProfile(userId, setUser, setProfile, setPreview, setUsername));

    await act(async () => {
      await result.current.fetchProfile();
    });

    // Should not update state on non-ok response
    expect(setUser).not.toHaveBeenCalled();
    expect(setProfile).not.toHaveBeenCalled();

    consoleSpy.mockRestore();
  });

  it("re-fetches when userId changes", async () => {
    const mockUser = { _id: "user_123", username: "testuser", email: "test@test.com", upiId: "test@ybl", gender: "Male" };
    authFetch.mockResolvedValue({
      ok: true,
      json: vi.fn().mockResolvedValue({ user: mockUser }),
    });

    const { result, rerender } = renderHook(
      ({ userId }) => useFetchProfile(userId, setUser, setProfile, setPreview, setUsername),
      { initialProps: { userId: "user_123" } }
    );

    await act(async () => {
      await result.current.fetchProfile();
    });

    expect(authFetch).toHaveBeenCalledTimes(1);

    // Change userId
    rerender({ userId: "user_456" });

    await act(async () => {
      await result.current.fetchProfile();
    });

    expect(authFetch).toHaveBeenCalledTimes(2);
  });
});