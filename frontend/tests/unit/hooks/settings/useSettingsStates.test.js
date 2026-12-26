// =============================================================================
// frontend/tests/unit/hooks/settings/useSettingsStates.test.js
// -----------------------------------------------------------------------------
// Unit tests for useSettingsStates and helper functions in useSettingsStates.js
// =============================================================================

// @vitest-environment jsdom

import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import {
  LOCK_TIMEOUT_OPTIONS,
  describeTimeout,
  useLockEnabled,
  useLockBusy,
  useStoredUser,
  usePinInputs,
  useLockTimeoutSec,
  useSignOutConfirm,
  useTimeoutSelect,
  useSettingsStates,
} from "../../../../src/hooks/settings/useSettingsStates";

describe("useSettingsStates and helpers", () => {
  describe("describeTimeout", () => {
    it("returns label for matching timeout option", () => {
      expect(describeTimeout(10)).toBe("10 sec");
      expect(describeTimeout(60)).toBe("1 min");
      expect(describeTimeout(1800)).toBe("30 min");
    });

    it("formats custom seconds under 60 correctly", () => {
      expect(describeTimeout(45)).toBe("45 sec");
    });

    it("formats custom seconds between 60 and 3600 as minutes", () => {
      expect(describeTimeout(120)).toBe("2 min");
    });

    it("formats custom seconds >= 3600 as hours", () => {
      expect(describeTimeout(7200)).toBe("2 hr");
    });
  });

  describe("individual state hooks", () => {
    it("useLockEnabled", () => {
      const { result } = renderHook(() => useLockEnabled());
      expect(result.current.lockEnabled).toBe(false);
      act(() => {
        result.current.setLockEnabled(true);
      });
      expect(result.current.lockEnabled).toBe(true);
    });

    it("useLockBusy", () => {
      const { result } = renderHook(() => useLockBusy());
      expect(result.current.lockBusy).toBe(false);
      act(() => {
        result.current.setLockBusy(true);
      });
      expect(result.current.lockBusy).toBe(true);
    });

    it("useStoredUser with localStorage data", () => {
      localStorage.setItem("user", JSON.stringify({ name: "Bob" }));
      const { result } = renderHook(() => useStoredUser());
      expect(result.current.user).toEqual({ name: "Bob" });
    });

    it("useStoredUser with empty localStorage", () => {
      localStorage.clear();
      const { result } = renderHook(() => useStoredUser());
      expect(result.current.user).toEqual({});
    });

    it("usePinInputs", () => {
      const { result } = renderHook(() => usePinInputs());
      expect(result.current.showPinSetup).toBe(false);
      expect(result.current.pinInput).toBe("");
      act(() => {
        result.current.setShowPinSetup(true);
        result.current.setPinInput("1234");
      });
      expect(result.current.showPinSetup).toBe(true);
      expect(result.current.pinInput).toBe("1234");
    });

    it("useLockTimeoutSec", () => {
      const { result } = renderHook(() => useLockTimeoutSec());
      expect(result.current.lockTimeoutSec).toBe(60);
      act(() => {
        result.current.setLockTimeoutSec(120);
      });
      expect(result.current.lockTimeoutSec).toBe(120);
    });

    it("useSignOutConfirm", () => {
      const { result } = renderHook(() => useSignOutConfirm());
      expect(result.current.showSignOutConfirm).toBe(false);
      act(() => {
        result.current.setShowSignOutConfirm(true);
      });
      expect(result.current.showSignOutConfirm).toBe(true);
    });

    it("useTimeoutSelect", () => {
      const { result } = renderHook(() => useTimeoutSelect());
      expect(result.current.showTimeoutSelect).toBe(false);
      act(() => {
        result.current.setShowTimeoutSelect(true);
      });
      expect(result.current.showTimeoutSelect).toBe(true);
    });

    it("useSettingsStates aggregates all hooks", () => {
      const { result } = renderHook(() => useSettingsStates());
      expect(result.current.useStoredUser).toBeDefined();
      expect(result.current.useLockEnabled).toBeDefined();
      expect(result.current.useLockBusy).toBeDefined();
      expect(result.current.usePinInputs).toBeDefined();
      expect(result.current.useLockTimeoutSec).toBeDefined();
      expect(result.current.useSignOutConfirm).toBeDefined();
      expect(result.current.useTimeoutSelect).toBeDefined();
    });
  });
});
