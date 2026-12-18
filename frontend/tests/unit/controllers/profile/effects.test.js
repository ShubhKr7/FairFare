// @vitest-environment jsdom

// =============================================================================
// frontend/tests/unit/controllers/profile/effects.test.js
// -----------------------------------------------------------------------------
// Unit tests for useProfileEffects and useFormHandlers
// =============================================================================

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { act, renderHook } from "@testing-library/react";
import {
  useProfileEffects,
  useFormHandlers,
} from "../../../../src/controllers/profile/effects";

describe("useProfileEffects controller", () => {
  const fetchProfile = vi.fn();
  const setDebouncedQuery = vi.fn();
  const handleScrollTop = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("calls handleScrollTop on mount", () => {
    renderHook(() =>
      useProfileEffects("testuser", fetchProfile, setDebouncedQuery, handleScrollTop)
    );
    expect(handleScrollTop).toHaveBeenCalledTimes(1);
  });

  it("calls fetchProfile on mount", () => {
    renderHook(() =>
      useProfileEffects("testuser", fetchProfile, setDebouncedQuery, handleScrollTop)
    );
    expect(fetchProfile).toHaveBeenCalledTimes(1);
  });

  it("debounces the username into setDebouncedQuery after 300ms", () => {
    renderHook(() =>
      useProfileEffects("  testuser  ", fetchProfile, setDebouncedQuery, handleScrollTop)
    );

    expect(setDebouncedQuery).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(300);
    });

    expect(setDebouncedQuery).toHaveBeenCalledWith("testuser");
  });

  it("cancels the pending debounce on cleanup when username changes", () => {
    const { rerender, unmount } = renderHook(
      ({ u }) => useProfileEffects(u, fetchProfile, setDebouncedQuery, handleScrollTop),
      { initialProps: { u: "alpha" } }
    );

    rerender({ u: "beta" });

    act(() => {
      vi.advanceTimersByTime(300);
    });

    // The first (alpha) timer was cancelled; only "beta" fired
    expect(setDebouncedQuery).not.toHaveBeenCalledWith("alpha");
    expect(setDebouncedQuery).toHaveBeenCalledWith("beta");
    unmount();
  });

  it("re-fetches when fetchProfile identity changes", () => {
    const fetchA = vi.fn();
    const fetchB = vi.fn();
    const { rerender } = renderHook(
      ({ f }) => useProfileEffects("testuser", f, setDebouncedQuery, handleScrollTop),
      { initialProps: { f: fetchA } }
    );

    expect(fetchA).toHaveBeenCalledTimes(1);

    rerender({ f: fetchB });

    expect(fetchB).toHaveBeenCalledTimes(1);
  });
});

describe("useFormHandlers controller", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("handleFormSubmit", () => {
    it("returns { ok } when the submit result has no error", async () => {
      const handleSubmit = vi.fn().mockResolvedValue({ ok: true, message: "done" });
      const { result } = renderHook(() =>
        useFormHandlers(handleSubmit, vi.fn())
      );

      let out;
      await act(async () => {
        out = await result.current.handleFormSubmit({ preventDefault: vi.fn() });
      });

      expect(handleSubmit).toHaveBeenCalledTimes(1);
      expect(out).toEqual({ ok: true });
    });

    it("returns { error } when the submit result has an error", async () => {
      const handleSubmit = vi.fn().mockResolvedValue({ ok: false, error: "boom" });
      const { result } = renderHook(() =>
        useFormHandlers(handleSubmit, vi.fn())
      );

      let out;
      await act(async () => {
        out = await result.current.handleFormSubmit({});
      });

      expect(out).toEqual({ error: "boom" });
    });
  });

  describe("handleSignOutConfirm", () => {
    it("returns { ok } when the sign out result has no error", async () => {
      const handleSignOutConfirmAction = vi
        .fn()
        .mockResolvedValue({ ok: true, message: "Signed out successfully" });
      const { result } = renderHook(() =>
        useFormHandlers(vi.fn(), handleSignOutConfirmAction)
      );

      let out;
      await act(async () => {
        out = await result.current.handleSignOutConfirm();
      });

      expect(out).toEqual({ ok: true });
    });

    it("returns { error } when the sign out result has an error", async () => {
      const handleSignOutConfirmAction = vi
        .fn()
        .mockResolvedValue({ ok: false, error: "Error signing out. Please try again." });
      const { result } = renderHook(() =>
        useFormHandlers(vi.fn(), handleSignOutConfirmAction)
      );

      let out;
      await act(async () => {
        out = await result.current.handleSignOutConfirm();
      });

      expect(out).toEqual({ error: "Error signing out. Please try again." });
    });
  });
});
