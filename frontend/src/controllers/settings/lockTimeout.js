import { useCallback } from "react";
import toast from "react-hot-toast";
import { setLockTimeout, fetchAppLockState } from "../../utils/appLock";
import { describeTimeout } from "../../hooks/settings/useSettingsStates";

export const useLockTimeout = (
  fetchLockState,
  setLockBusy,
  setLockTimeoutSec
) => {
  const handleLockTimeoutChange = useCallback(
    async (seconds) => {
      setLockBusy(true);
      try {
        await setLockTimeout(seconds);
        setLockTimeoutSec(seconds);
        await fetchAppLockState();
        window.dispatchEvent(new Event("fairfare-applock-state"));
        toast.success(`Lock timeout updated to ${describeTimeout(seconds)}`);
      } catch (err) {
        toast.error("Failed to update lock timeout. Please try again.");
        await fetchLockState();
      } finally {
        setLockBusy(false);
      }
    },
    [fetchLockState, setLockBusy, setLockTimeoutSec]
  );

  return { handleLockTimeoutChange };
};
