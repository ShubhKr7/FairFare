import { useEffect, useCallback } from "react";
import {
  isAppLockEnabled,
  getLockTimeout,
  fetchAppLockState,
} from "../../utils/appLock";

export const useFetchLockState = (setLockEnabled, setLockTimeoutSec) => {
  const fetchLockState = useCallback(async () => {
    try {
      const enabled = await isAppLockEnabled();
      const timeout = await getLockTimeout();
      setLockEnabled(enabled);
      setLockTimeoutSec(timeout);
    } catch (err) {
      console.error("Failed to fetch lock state:", err);
    }
  }, [isAppLockEnabled, getLockTimeout, setLockEnabled, setLockTimeoutSec]);

  useEffect(() => {
    fetchAppLockState();
    fetchLockState();
  }, [fetchLockState]);

  return { fetchLockState };
};
