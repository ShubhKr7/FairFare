import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { act, renderHook } from "@testing-library/react";

const toastSuccessMock = vi.fn();
const toastErrorMock = vi.fn();

vi.mock("react-hot-toast", () => ({
  default: {
    success: toastSuccessMock,
    error: toastErrorMock,
  },
}));

vi.mock("../../../../src/utils/appLock", () => ({
  registerAppLock: vi.fn(),
  registerPin: vi.fn(),
  disableAppLock: vi.fn(),
  fetchAppLockState: vi.fn(),
  isAppLockEnabled: vi.fn(),
  getLockTimeout: vi.fn(),
  setLockTimeout: vi.fn(),
  clearAppLock: vi.fn(),
  isPinSet: vi.fn(),
  updateLastActive: vi.fn(),
}));

const {
  registerAppLock,
  registerPin,
  disableAppLock,
  fetchAppLockState,
  isAppLockEnabled,
  getLockTimeout,
  setLockTimeout,
  clearAppLock,
  isPinSet,
  updateLastActive,
} = await import("../../../../src/utils/appLock");
const { useAppLockToggle } = await import("../../../../src/controllers/settings/appLock");

describe("useAppLockToggle controller", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.resetAllMocks();
    vi.spyOn(console, "warn").mockImplementation(() => {});
  });

  describe("disable path (lockEnabled is true)", () => {
    it("disables app lock and calls disableAppLock", async () => {
      isAppLockEnabled.mockResolvedValue(true);
      disableAppLock.mockResolvedValue(undefined);
      fetchAppLockState.mockResolvedValue(undefined);

      const setLockEnabled = vi.fn();
      const setLockBusy = vi.fn();

      const { result } = renderHook(
        () => useAppLockToggle(true, setLockEnabled, setLockBusy, vi.fn()),
        { initialProps: { setLockEnabled, setLockBusy } }
      );

      await act(async () => {
        await result.current.handleToggleAppLock();
      });

      expect(disableAppLock).toHaveBeenCalled();
      expect(setLockEnabled).toHaveBeenCalledWith(false);
      expect(fetchAppLockState).toHaveBeenCalled();
      expect(toastSuccessMock).toHaveBeenCalledWith(
        "App lock is now off."
      );
    });

    it("handles disable error and re-fetches lock state", async () => {
      isAppLockEnabled.mockResolvedValue(true);
      disableAppLock.mockRejectedValue(new Error("Disable failed"));

      const setLockEnabled = vi.fn();
      const setLockBusy = vi.fn();

      const { result } = renderHook(
        () => useAppLockToggle(true, setLockEnabled, setLockBusy, fetchAppLockState),
        { initialProps: { setLockEnabled, setLockBusy } }
      );

      await act(async () => {
        await result.current.handleToggleAppLock();
      });

      expect(setLockBusy).toHaveBeenCalledWith(false);
      expect(fetchAppLockState).toHaveBeenCalled();
      expect(toastErrorMock).toHaveBeenCalledWith(
        "Failed to disable app lock. Please try again."
      );
    });
  });

  describe("enable path (lockEnabled is false)", () => {
    beforeEach(() => {
      // Mock prompt to return a valid PIN
      vi.spyOn(window, "prompt").mockImplementation((msg) => {
        if (msg.includes("4-digit PIN")) return "1234";
        return null;
      });
    });

    it("prompts for PIN and enables app lock with PIN backup", async () => {
      isAppLockEnabled.mockResolvedValue(false);
      registerPin.mockResolvedValue(undefined);
      registerAppLock.mockResolvedValue(undefined);
      fetchAppLockState.mockResolvedValue(undefined);

      const setLockEnabled = vi.fn();
      const setLockBusy = vi.fn();

      const { result } = renderHook(
        () => useAppLockToggle(false, setLockEnabled, setLockBusy, vi.fn()),
        { initialProps: { setLockEnabled, setLockBusy } }
      );

      await act(async () => {
        await result.current.handleToggleAppLock();
      });

      expect(window.prompt).toHaveBeenCalled();
      expect(registerPin).toHaveBeenCalledWith("1234");
      expect(registerAppLock).toHaveBeenCalled();
      expect(setLockEnabled).toHaveBeenCalledWith(true);
      expect(fetchAppLockState).toHaveBeenCalled();
      expect(toastSuccessMock).toHaveBeenCalledWith(
        "App lock enabled with PIN backup"
      );
    });

    it("handles invalid PIN and shows error", async () => {
      // Override prompt to return null (simulate user clicking Cancel/invalid PIN)
      vi.spyOn(window, "prompt").mockImplementation(() => null);

      isAppLockEnabled.mockResolvedValue(false);

      const setLockEnabled = vi.fn();
      const setLockBusy = vi.fn();

      const { result } = renderHook(
        () => useAppLockToggle(false, setLockEnabled, setLockBusy, vi.fn()),
        { initialProps: { setLockEnabled, setLockBusy } }
      );

      await act(async () => {
        await result.current.handleToggleAppLock();
      });

      expect(window.prompt).toHaveBeenCalled();
      expect(toastErrorMock).toHaveBeenCalledWith(
        "Invalid PIN. Must be 4 digits. App lock cannot be enabled without a PIN."
      );
      expect(registerPin).not.toHaveBeenCalled();
    });

    it("handles biometric enrollment failure gracefully (PIN backup active)", async () => {
      isAppLockEnabled.mockResolvedValue(false);
      registerPin.mockResolvedValue(undefined);
      // registerAppLock throws to simulate biometric failure
      registerAppLock.mockRejectedValue(new Error("Biometric failed"));
      fetchAppLockState.mockResolvedValue(undefined);

      const setLockEnabled = vi.fn();
      const setLockBusy = vi.fn();

      const { result } = renderHook(
        () => useAppLockToggle(false, setLockEnabled, setLockBusy, fetchAppLockState),
        { initialProps: { setLockEnabled, setLockBusy } }
      );

      await act(async () => {
        await result.current.handleToggleAppLock();
      });

      // PIN should still be registered even if biometrics fail
      expect(registerPin).toHaveBeenCalled();
      // Biometric error should be caught and warned
      expect(console.warn).toHaveBeenCalledTimes(1);
      expect(setLockEnabled).toHaveBeenCalledWith(true);
      expect(fetchAppLockState).toHaveBeenCalled();
      expect(toastSuccessMock).toHaveBeenCalledWith(
        "App lock enabled with PIN backup"
      );
    });

    it("handles registration error and shows toast", async () => {
      isAppLockEnabled.mockResolvedValue(false);
      registerPin.mockRejectedValue(new Error("PIN registration failed"));

      const setLockEnabled = vi.fn();
      const setLockBusy = vi.fn();

      const { result } = renderHook(
        () => useAppLockToggle(false, setLockEnabled, setLockBusy, vi.fn()),
        { initialProps: { setLockEnabled, setLockBusy } }
      );

      await act(async () => {
        await result.current.handleToggleAppLock();
      });

      expect(toastErrorMock).toHaveBeenCalledWith(
        "Failed to set up app lock. Please try again."
      );
      expect(setLockBusy).toHaveBeenCalledWith(false);
    });

    it("re-fetches lock state after enable in finally block", async () => {
      isAppLockEnabled.mockResolvedValue(false);
      registerPin.mockResolvedValue(undefined);
      registerAppLock.mockResolvedValue(undefined);
      fetchAppLockState.mockResolvedValue(undefined);

      const setLockEnabled = vi.fn();
      const setLockBusy = vi.fn();

      const { result } = renderHook(
        () => useAppLockToggle(false, setLockEnabled, setLockBusy, vi.fn()),
        { initialProps: { setLockEnabled, setLockBusy } }
      );

      await act(async () => {
        await result.current.handleToggleAppLock();
      });

      // fetchLockState should be called in finally block
      expect(fetchAppLockState).toHaveBeenCalled();
    });
  });
});