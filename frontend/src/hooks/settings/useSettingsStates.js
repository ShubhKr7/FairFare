import { useState } from "react";

// "Lock after" choices, in seconds. Minimum is 10s — there is no
// "immediately" option, so the app stays open while the user is active.
export const LOCK_TIMEOUT_OPTIONS = [
  { value: 10, label: "10 sec" },
  { value: 30, label: "30 sec" },
  { value: 60, label: "1 min" },
  { value: 300, label: "5 min" },
  { value: 900, label: "15 min" },
  { value: 1800, label: "30 min" },
];

// Human label for any timeout (matches an option when possible, otherwise
// falls back to sec/min/hr so stored values outside the list still read).
export const describeTimeout = (seconds) => {
  const found = LOCK_TIMEOUT_OPTIONS.find((o) => o.value === seconds);
  if (found) return found.label;
  if (seconds < 60) return `${seconds} sec`;
  if (seconds < 3600) return `${Math.round(seconds === 0 ? 0 : seconds / 60)} min`;
  return `${Math.round(seconds === 0 ? 0 : seconds / 3600)} hr`;
};

export const useLockEnabled = () => {
  const [lockEnabled, setLockEnabled] = useState(false);
  return { lockEnabled, setLockEnabled };
};

export const useLockBusy = () => {
  const [lockBusy, setLockBusy] = useState(false);
  return { lockBusy, setLockBusy };
};

// The signed-in user is read once from localStorage (set at login) and
// never changes while the page is mounted.
export const useStoredUser = () => {
  const [user] = useState(() => JSON.parse(localStorage.getItem("user") || "{}"));
  return { user };
};

export const usePinInputs = () => {
  const [showPinSetup, setShowPinSetup] = useState(false);
  const [pinInput, setPinInput] = useState("");
  return { showPinSetup, setShowPinSetup, pinInput, setPinInput };
};

// Default to 1 minute (60s) — that's the minimum user-friendly idle window.
export const useLockTimeoutSec = () => {
  const [lockTimeoutSec, setLockTimeoutSec] = useState(60);
  return { lockTimeoutSec, setLockTimeoutSec };
};

export const useSignOutConfirm = () => {
  const [showSignOutConfirm, setShowSignOutConfirm] = useState(false);
  return { showSignOutConfirm, setShowSignOutConfirm };
};

export const useTimeoutSelect = () => {
  const [showTimeoutSelect, setShowTimeoutSelect] = useState(false);
  return { showTimeoutSelect, setShowTimeoutSelect };
};

export const useSettingsStates = () => ({
  useStoredUser: useStoredUser(),
  useLockEnabled: useLockEnabled(),
  useLockBusy: useLockBusy(),
  usePinInputs: usePinInputs(),
  useLockTimeoutSec: useLockTimeoutSec(),
  useSignOutConfirm: useSignOutConfirm(),
  useTimeoutSelect: useTimeoutSelect(),
});
