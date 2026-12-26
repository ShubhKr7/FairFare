// =============================================================================
// frontend/tests/unit/controllers/settings/pinSetup.test.js
// -----------------------------------------------------------------------------
// Unit tests for the usePinSetupController controller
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

vi.mock("../../../../src/utils/appLock", () => ({
  registerPin: vi.fn(),
  fetchAppLockState: vi.fn(),
  isPinSet: vi.fn(),
}));

const { registerPin, fetchAppLockState, isPinSet } = await import(
  "../../../../src/utils/appLock"
);
const { usePinSetupController } = await import("../../../../src/controllers/settings/pinSetup");

describe("usePinSetupController", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("handlePinSetup", () => {
    it("returns early if pinInput is not a valid 4-digit number", async () => {
      const setPinInput = vi.fn();
      const setShowPinSetup = vi.fn();
      const setLockBusy = vi.fn();

      const { result } = renderHook(
        ({ pinInput, setPinInput, setShowPinSetup, setLockBusy }) => usePinSetupController(
          pinInput,
          setPinInput,
          setShowPinSetup,
          setLockBusy
        ),
        { initialProps: { pinInput: "123", setPinInput, setShowPinSetup, setLockBusy } }
      );

      await act(async () => {
        await result.current.handlePinSetup();
      });

      expect(setPinInput).not.toHaveBeenCalled(); // shouldn't clear
      expect(setShowPinSetup).not.toHaveBeenCalled();
      expect(setLockBusy).not.toHaveBeenCalled();
      expect(toastErrorMock).toHaveBeenCalledWith(
        "PIN must be a 4-digit number"
      );
    });

    it("accepts valid 4-digit PIN and registers it", async () => {
      const setPinInput = vi.fn();
      const setShowPinSetup = vi.fn();
      const setLockBusy = vi.fn();

      registerPin.mockResolvedValue(undefined);
      fetchAppLockState.mockResolvedValue(undefined);

      const { result } = renderHook(
        ({ pinInput, setPinInput, setShowPinSetup, setLockBusy }) => usePinSetupController(
          pinInput,
          setPinInput,
          setShowPinSetup,
          setLockBusy
        ),
        { initialProps: { pinInput: "1234", setPinInput, setShowPinSetup, setLockBusy } }
      );

      await act(async () => {
        await result.current.handlePinSetup();
      });

      expect(registerPin).toHaveBeenCalledWith("1234");
      expect(setPinInput).toHaveBeenCalledWith("");
      expect(setShowPinSetup).toHaveBeenCalledWith(false);
      expect(setLockBusy).toHaveBeenCalledWith(false);
      expect(fetchAppLockState).toHaveBeenCalled();
      expect(toastSuccessMock).toHaveBeenCalledWith(
        "PIN lock enabled"
      );
    });

    it("handles already-set PIN case (PIN updated vs PIN lock enabled)", async () => {
      const setPinInput = vi.fn();
      const setShowPinSetup = vi.fn();
      const setLockBusy = vi.fn();

      isPinSet.mockReturnValue(true); // PIN already set
      registerPin.mockResolvedValue(undefined);
      fetchAppLockState.mockResolvedValue(undefined);

      const { result } = renderHook(
        ({ pinInput, setPinInput, setShowPinSetup, setLockBusy }) => usePinSetupController(
          pinInput,
          setPinInput,
          setShowPinSetup,
          setLockBusy
        ),
        { initialProps: { pinInput: "1234", setPinInput, setShowPinSetup, setLockBusy } }
      );

      await act(async () => {
        await result.current.handlePinSetup();
      });

      expect(registerPin).toHaveBeenCalledWith("1234");
      expect(toastSuccessMock).toHaveBeenCalledWith(
        "PIN updated"
      );
      expect(setLockBusy).toHaveBeenCalledWith(false);
    });

    it("shows error toast on registration failure", async () => {
      const setPinInput = vi.fn();
      const setShowPinSetup = vi.fn();
      const setLockBusy = vi.fn();

      registerPin.mockRejectedValue(new Error("Registration failed"));

      const { result } = renderHook(
        ({ pinInput, setPinInput, setShowPinSetup, setLockBusy }) => usePinSetupController(
          pinInput,
          setPinInput,
          setShowPinSetup,
          setLockBusy
        ),
        { initialProps: { pinInput: "1234", setPinInput, setShowPinSetup, setLockBusy } }
      );

      await act(async () => {
        await result.current.handlePinSetup();
      });

      expect(setLockBusy).toHaveBeenCalledWith(false);
      expect(toastErrorMock).toHaveBeenCalledWith(
        "Failed to set up PIN. Please try again."
      );
    });

    it("handles empty/invalid PIN gracefully", async () => {
      const setPinInput = vi.fn();
      const setShowPinSetup = vi.fn();
      const setLockBusy = vi.fn();

      // Test with too-short PIN
      const { result } = renderHook(
        ({ pinInput, setPinInput, setShowPinSetup, setLockBusy }) => usePinSetupController(
          pinInput,
          setPinInput,
          setShowPinSetup,
          setLockBusy
        ),
        { initialProps: { pinInput: "12", setPinInput, setShowPinSetup, setLockBusy } }
      );

      await act(async () => {
        await result.current.handlePinSetup();
      });

      expect(toastErrorMock).toHaveBeenCalledWith(
        "PIN must be a 4-digit number"
      );
      expect(setLockBusy).not.toHaveBeenCalled();
    });
  });
});