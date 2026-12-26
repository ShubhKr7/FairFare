import { useCallback } from "react";
import toast from "react-hot-toast";
import {
  registerAppLock,
  registerPin,
  disableAppLock,
  fetchAppLockState,
} from "../../utils/appLock";

export const useAppLockToggle = (
  lockEnabled,
  setLockEnabled,
  setLockBusy,
  fetchLockState
) => {
  const handleToggleAppLock = useCallback(async () => {
    if (lockEnabled) {
      setLockBusy(true);
      try {
        await disableAppLock();
        setLockEnabled(false);
        await fetchAppLockState();
        window.dispatchEvent(new Event("fairfare-applock-state"));
        toast.success("App lock is now off.");
      } catch (err) {
        toast.error("Failed to disable app lock. Please try again.");
        await fetchLockState();
      } finally {
        setLockBusy(false);
      }
      return;
    }

    // Enable path: prompt for PIN first, then register fingerprint
    const pin = prompt(
      "Enter a 4-digit PIN for backup authentication (required when setting up app lock):"
    );
    if (!pin || !/^\d{4}$/.test(pin)) {
      toast.error("Invalid PIN. Must be 4 digits. App lock cannot be enabled without a PIN.");
      return;
    }

    setLockBusy(true);
    try {
      // Register PIN first (mandatory)
      await registerPin(pin);
      // Register fingerprint (optional / graceful)
      try {
        await registerAppLock();
      } catch (biometricErr) {
        console.warn("Biometric enrollment skipped or failed, PIN backup is active:", biometricErr);
      }
      setLockEnabled(true);
      await fetchAppLockState();
      window.dispatchEvent(new Event("fairfare-applock-state"));
      toast.success("App lock enabled with PIN backup");
    } catch (err) {
      console.error("Setup error:", err);
      toast.error("Failed to set up app lock. Please try again.");
    } finally {
      setLockBusy(false);
      await fetchLockState();
    }
  }, [lockEnabled, setLockEnabled, setLockBusy, fetchLockState]);

  return { handleToggleAppLock };
};
