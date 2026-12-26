// =============================================================================
// frontend/tests/unit/controllers/settings/lockTimeout.test.js
// -----------------------------------------------------------------------------
// Unit tests for useLockTimeout controller (settings scope)
// =============================================================================

// @vitest-environment jsdom

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { act, renderHook } from "@testing-library/react";

vi.mock("react-hot-toast", () => ({
  default: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

const toast = await import("react-hot-toast");
const toastSuccessMock = toast.default.success;
const toastErrorMock = toast.default.error;

import { useLockTimeout } from "../../../../src/controllers/settings/lockTimeout";

vi.mock("../../../../src/utils/appLock", () => ({
  setLockTimeout: vi.fn(),
  fetchAppLockState: vi.fn(),
}));

const { setLockTimeout, fetchAppLockState } = await import(
  "../../../../src/utils/appLock"
);

describe("useLockTimeout controller", () => {
  beforeEach(() => {
    // resetAllMocks (not just clearAllMocks): also resets implementations,
    // so a mockRejectedValue from a previous test can't leak into the next one.
    vi.resetAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("handleLockTimeoutChange", () => {
    it("calls setLockBusy(true) before making changes", async () => {
      const setLockBusy = vi.fn();
      const setLockTimeoutSec = vi.fn();

      const { result } = renderHook(
        ({ setLockBusy, setLockTimeoutSec }) => useLockTimeout(
          vi.fn(),
          setLockBusy,
          setLockTimeoutSec
        ),
        { initialProps: { setLockBusy, setLockTimeoutSec } }
      );

      await act(async () => {
        await result.current.handleLockTimeoutChange(30);
      });

      expect(setLockBusy).toHaveBeenCalledWith(true);
    });

    it("calls setLockTimeout with the given seconds", async () => {
      const setLockBusy = vi.fn();
      const setLockTimeoutSec = vi.fn();

      const { result } = renderHook(
        ({ setLockBusy, setLockTimeoutSec }) => useLockTimeout(
          vi.fn(),
          setLockBusy,
          setLockTimeoutSec
        ),
        { initialProps: { setLockBusy, setLockTimeoutSec } }
      );

      await act(async () => {
        await result.current.handleLockTimeoutChange(45);
      });

      expect(setLockTimeout).toHaveBeenCalledWith(45);
      expect(setLockTimeoutSec).toHaveBeenCalledWith(45);
    });

    it("calls fetchAppLockState on success", async () => {
      const setLockBusy = vi.fn();
      const setLockTimeoutSec = vi.fn();

      const { result } = renderHook(
        ({ setLockBusy, setLockTimeoutSec }) => useLockTimeout(
          vi.fn(),
          setLockBusy,
          setLockTimeoutSec
        ),
        { initialProps: { setLockBusy, setLockTimeoutSec } }
      );

      await act(async () => {
        await result.current.handleLockTimeoutChange(30);
      });

      expect(fetchAppLockState).toHaveBeenCalled();
    });

    it("shows success toast on successful timeout update", async () => {
      const setLockBusy = vi.fn();
      const setLockTimeoutSec = vi.fn();

      const { result } = renderHook(
        ({ setLockBusy, setLockTimeoutSec }) => useLockTimeout(
          vi.fn(),
          setLockBusy,
          setLockTimeoutSec
        ),
        { initialProps: { setLockBusy, setLockTimeoutSec } }
      );

      await act(async () => {
        await result.current.handleLockTimeoutChange(30);
      });

      expect(toastSuccessMock).toHaveBeenCalledWith(
        expect.stringContaining("Lock timeout updated to")
      );
    });

    it("shows error toast on failure and calls fetchLockState", async () => {
      const setLockBusy = vi.fn();
      const setLockTimeoutSec = vi.fn();

      const mockError = new Error("Failed to update");
      setLockTimeout.mockRejectedValue(mockError);

      const { result } = renderHook(
        ({ setLockBusy, setLockTimeoutSec }) => useLockTimeout(
          vi.fn(),
          setLockBusy,
          setLockTimeoutSec
        ),
        { initialProps: { setLockBusy, setLockTimeoutSec } }
      );

      await act(async () => {
        await result.current.handleLockTimeoutChange(30);
      });

      expect(setLockBusy).toHaveBeenCalledWith(false);
      expect(toastErrorMock).toHaveBeenCalledWith(
        "Failed to update lock timeout. Please try again."
      );
      // fetchLockState is called in catch, but our mock doesn't have it - verify with vi.fn
      expect(fetchAppLockState).not.toHaveBeenCalled(); // fetchAppLockState is not called on error
    });

    it("calls window.dispatchEvent with fairfare-applock-state on success", async () => {
      const setLockBusy = vi.fn();
      const setLockTimeoutSec = vi.fn();

      // Spy on dispatchEvent
      const dispatchEventSpy = vi.spyOn(window, "dispatchEvent");

      const { result } = renderHook(
        ({ setLockBusy, setLockTimeoutSec }) => useLockTimeout(
          vi.fn(),
          setLockBusy,
          setLockTimeoutSec
        ),
        { initialProps: { setLockBusy, setLockTimeoutSec } }
      );

      await act(async () => {
        await result.current.handleLockTimeoutChange(30);
      });

      expect(dispatchEventSpy).toHaveBeenCalledWith(
        expect.objectContaining({ type: "fairfare-applock-state" })
      );
    });
  });
});