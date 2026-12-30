import { useCallback, useEffect, useRef, useState } from "react";
import Cookies from "js-cookie";
import { Fingerprint, AlertCircle, LogOut } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import toast from "react-hot-toast";
import api from "../utils/api";
import {
  isAppLockEnabledSync,
  isAppLockExpired,
  shouldLockNowSync,
  verifyAppLock,
  verifyPin,
  disableAppLock,
  updateLastActive,
  fetchAppLockState,
  clearAppLock,
  clearCredential,
  hasPinSet,
  hasCredential,
  registerPin,
  LAST_ACTIVE_KEY,
} from "../utils/appLock";

// Full-screen biometric gate. Rendered above the router in main.jsx so it
// covers every route (including /dashboard). It only activates when app lock is
// enabled, the user is signed in, and the configured "lock after" idle
// window has elapsed — not on every launch while the user has been active.
const AppLockGate = ({ children }) => {
  const [locked, setLocked] = useState(false);
  const [attempting, setAttempting] = useState(false);
  const [error, setError] = useState("");
  const [unlocked, setUnlocked] = useState(false);
  const [isInitializing, setIsInitializing] = useState(true);
  const [pinInput, setPinInput] = useState("");
  const [showPinEntry, setShowPinEntry] = useState(false);
  const [showSignOutConfirm, setShowSignOutConfirm] = useState(false);
  const [mandatoryPin, setMandatoryPin] = useState("");
  const [mandatoryBusy, setMandatoryBusy] = useState(false);

  const gateActive = locked && !unlocked;

  // Single place that raises the gate (used by init, the idle watcher, and
  // the visibility listener), so "locked" and "unlocked" can't drift apart.
  const lockNow = useCallback(() => {
    setUnlocked(false);
    setLocked(true);
  }, []);

  // Initialize: fetch app lock state from the backend. A fresh page load
  // (reload / hard refresh) is treated as a new session, so when app lock is
  // enabled the gate checks the idle timeout before locking.
  useEffect(() => {
    const initializeGate = async () => {
      if (!Cookies.get("id") || !Cookies.get("authToken")) return;

      // Snapshot local state BEFORE the fetch so a failed backend request
      // (offline, 401) still fails closed on page reload.
      const wasEnabledLocally = isAppLockEnabledSync();

      let state = null;
      try {
        state = await fetchAppLockState();
      } catch {
        // fetchAppLockState returns null on API errors - guard anyway.
      }

      if (state?.appLockEnabled === true || (state === null && wasEnabledLocally)) {
        // Only lock when the user actually has an auth method enrolled
        // (fingerprint credential or PIN). Otherwise a stale/enabled flag
        // with no fingerprint opted in would trap the user on the mandatory
        // PIN setup screen on every reload.
        if (hasCredential() || hasPinSet()) {
          // A hard refresh must not bypass the lock: show the gate whenever
          // the last activity (restored from the backend or stored locally)
          // is older than the configured timeout. Fails closed on unknown
          // activity, so a fresh load locks unless the user was just active.
          if (isAppLockExpired()) {
            lockNow();
          }
          // Start idle-timeout tracking from now if no timestamp exists yet.
          if (!localStorage.getItem(LAST_ACTIVE_KEY)) await updateLastActive();
        }
      }
    };

    initializeGate().finally(() => setIsInitializing(false));
  }, [lockNow]);

  // When the user disables the lock from the settings page, drop the gate.
  useEffect(() => {
    const sync = () => {
      if (
        !isAppLockEnabledSync() ||
        (!hasCredential() && !hasPinSet()) ||
        !Cookies.get("id") ||
        !Cookies.get("authToken")
      ) {
        setLocked(false);
        setUnlocked(false);
      }
    };
    window.addEventListener("fairfare-applock-state", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("fairfare-applock-state", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  // Record user activity so "idle time" only counts while the user is
  // actually away from the app. Throttled to one write every 2 seconds so
  // constant clicks don't hammer localStorage, yet coarse enough that a
  // 10-second idle window can never fire while the user is active.
  const lastTickRef = useRef(0);
  const markActive = useCallback(() => {
    if (!Cookies.get("id") || !Cookies.get("authToken")) return;
    const now = Date.now();
    if (now - lastTickRef.current < 2000) return;
    lastTickRef.current = now;
    updateLastActive();
  }, []);

  useEffect(() => {
    if (gateActive) return; // while the gate is up, activity is irrelevant
    const onActivity = markActive;
    window.addEventListener("pointerdown", onActivity);
    window.addEventListener("keydown", onActivity);
    window.addEventListener("touchstart", onActivity, { passive: true });
    window.addEventListener("wheel", onActivity, { passive: true });
    return () => {
      window.removeEventListener("pointerdown", onActivity);
      window.removeEventListener("keydown", onActivity);
      window.removeEventListener("touchstart", onActivity);
      window.removeEventListener("wheel", onActivity);
    };
  }, [gateActive, markActive]);

  // While unlocked, watch for the idle window expiring or the app being
  // backgrounded. A page reload locks unconditionally (see init above);
  // these only handle re-locks *during* an active session.
  useEffect(() => {
    if (gateActive) return;

    let backgroundTimestamp = null;

    const check = () => {
      if (shouldLockNowSync()) lockNow();
    };

    const interval = setInterval(check, 10000);

    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        backgroundTimestamp = Date.now();
        return;
      }
      if (document.visibilityState !== "visible") return;
      const wasHiddenAt = backgroundTimestamp;
      backgroundTimestamp = null;
      // Locked away for more than 60 seconds → lock immediately;
      // otherwise fall back to the idle-timeout check.
      if (wasHiddenAt && Date.now() - wasHiddenAt > 60_000) {
        lockNow();
      } else {
        check();
      }
    };

    const onFocus = () => {
      check();
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("focus", onFocus);

    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("focus", onFocus);
    };
  }, [gateActive, lockNow]);

  const handleUnlock = useCallback(async () => {
    setAttempting(true);
    setError("");
    // An empty PIN means this attempt came from the "Use Fingerprint" button.
    const fingerprintAttempt = pinInput === "";
    try {
      // If PIN is set, verify with PIN; otherwise use biometric
      const ok = await verifyAppLock(pinInput);
      if (ok) {
        updateLastActive();
        setUnlocked(true);
        setLocked(false);
        setPinInput("");
        setShowPinEntry(false);
      } else if (fingerprintAttempt && !hasCredential()) {
        // No fingerprint data found (locally or on the backend) - fall back to PIN.
        setError("No fingerprint data found. Use your PIN instead.");
        setShowPinEntry(true);
      } else {
        setError("Authentication failed. Please try again.");
      }
    } catch {
      setError("Authentication failed. Please try again.");
    } finally {
      setAttempting(false);
    }
  }, [pinInput]);

  const handleMandatoryPinSetup = useCallback(async () => {
    if (!mandatoryPin.match(/^\d{4}$/)) {
      setError("PIN must be a 4-digit number");
      return;
    }
    setMandatoryBusy(true);
    setError("");
    try {
      await registerPin(mandatoryPin);
      setUnlocked(true);
      setLocked(false);
      window.dispatchEvent(new Event("fairfare-applock-state"));
      toast.success("PIN set successfully. App lock active.");
    } catch (err) {
      setError("Failed to set PIN. Please try again.");
    } finally {
      setMandatoryBusy(false);
    }
  }, [mandatoryPin]);

  const handleSignOut = useCallback(async () => {
    setAttempting(true);
    setError("");
    try {
      // Server-side revoke the long-lived JWT (best-effort — local cleanup
      // below always runs so the user is never stuck).
      await api.post("/user/logout").catch(() => {});
      // Clear app lock state
      await disableAppLock();
      clearAppLock();
      // Clear auth cookies - this forces re-login
      Cookies.remove("id");
      Cookies.remove("authToken");
      // Notify any listeners
      window.dispatchEvent(new Event("fairfare-applock-state"));
      // Redirect to login page
      window.location.href = "/log-in";
    } catch (err) {
      console.error("Failed to sign out:", err);
      setError("Failed to sign out. Please try again.");
      setAttempting(false);
    }
  }, []);

  const handleRemoveFingerprint = useCallback(async () => {
    setMandatoryBusy(true);
    setError("");
    try {
      if (hasPinSet()) {
        // PIN still covers authentication - only drop the biometric credential
        await clearCredential();
      } else {
        // No PIN: removing the fingerprint leaves no auth method, so disable
        // the lock instead of leaving it enabled but unenforceable.
        await disableAppLock();
        clearAppLock();
      }
      setUnlocked(true);
      setLocked(false);
      window.dispatchEvent(new Event("fairfare-applock-state"));
      toast.success("Fingerprint lock removed.");
    } catch (err) {
      console.error("Failed to remove fingerprint:", err);
      setError("Failed to remove fingerprint. Please try again.");
    } finally {
      setMandatoryBusy(false);
    }
  }, []);

  // While initializing (fetching from backend), show children
  // The gate is only active when locked is true and not initializing
  if (isInitializing) {
    return children;
  }

  // Gate is active when locked and user is not yet unlocked
  if (!gateActive) return children;

  // Never block the user if they have neither a fingerprint credential nor a PIN enrolled
  if (!hasCredential() && !hasPinSet()) return children;

  // If app lock is enabled with a fingerprint credential but no PIN is set,
  // show mandatory PIN setup popup (user has biometric but no PIN fallback)
  if (hasCredential() && !hasPinSet()) {
    return (
      <div className="fixed inset-0 z-[200] flex items-center justify-center bg-zinc-950 overflow-hidden">
        {/* Background FX — matches the dashboard theme */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top:[-20%] right:[-10%] w:[70%] h:[70%] bg-indigo-900/20 rounded-full blur-[120px]"></div>
          <div className="absolute bottom:[-20%] left:[-10%] w:[70%] h:[70%] bg-fuchsia-900/20 rounded-full blur-[120px]"></div>
          <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-[0.05]"></div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="relative z-10 w-full max-w-sm mx-4"
        >
          <div className="relative bg-black/40 backdrop-blur-2xl border border-white/10 rounded-3xl p-8 shadow-2xl ring-1 ring-white/5 text-center">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-tr from-amber-500/20 to-transparent border border-amber-500/30 mb-5 shadow-lg">
              <AlertCircle className="w-8 h-8 text-amber-300" />
            </div>

            <h1 className="text-2xl font-bold text-white tracking-tight">
              PIN Setup Required
            </h1>
            <p className="text-white/60 text-sm mt-2">
              A 4-digit PIN is now mandatory when app lock is enabled.
            </p>

            <AnimatePresence>
              {error && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="mt-4 flex items-center justify-center gap-2 p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-xs font-medium text-red-300"
                >
                  <AlertCircle className="w-4 h-4" />
                  {error}
                </motion.div>
              )}
            </AnimatePresence>

            <div className="flex justify-center gap-3 my-6">
              {Array.from({ length: 4 }).map((_, i) => (
                <input
                  key={i}
                  ref={(el) => { if (el) el.dataset.index = i; }}
                  type="text"
                  inputMode="numeric"
                  maxLength={1}
                  value={mandatoryPin[i] || ""}
                  onChange={(e) => {
                    const digit = e.target.value.replace(/\D/g, "");
                    const newPin = mandatoryPin.split("");
                    newPin[i] = digit;
                    setMandatoryPin(newPin.join(""));
                    // Auto-advance to next input if a digit is entered
                    if (digit && i < 3) {
                      const nextInput = e.target.parentElement?.querySelector(`input[data-index="${i + 1}"]`);
                      nextInput?.focus();
                    }
                  }}
                  onFocus={(e) => e.target.select()}
                  className="w-12 h-12 text-center text-xl font-bold rounded-lg bg-zinc-800 border border-white/5 text-white focus:border-amber-500 focus:outline-none transition-colors"
                />
              ))}
            </div>

            <button
              onClick={handleMandatoryPinSetup}
              disabled={mandatoryBusy || mandatoryPin.length !== 4}
              className="w-full overflow-hidden rounded-xl py-4 font-semibold text-sm tracking-wide transition-all duration-300 bg-amber-600 text-white hover:bg-amber-500 shadow-[0_0_20px_rgba(217,119,6,0.3)] disabled:opacity-50"
            >
              {mandatoryBusy ? "Setting up..." : "Set PIN & Unlock"}
            </button>

            <button
              onClick={handleRemoveFingerprint}
              disabled={mandatoryBusy}
              className="w-full mt-3 overflow-hidden rounded-xl py-3 font-semibold text-sm tracking-wide transition-all duration-300 bg-zinc-700/60 text-white hover:bg-zinc-600 disabled:opacity-50"
            >
              Remove Fingerprint Lock
            </button>

            <button
              onClick={handleSignOut}
              disabled={mandatoryBusy}
              className="w-full mt-3 overflow-hidden rounded-xl py-3 font-semibold text-sm tracking-wide transition-all duration-300 bg-red-500/20 text-red-300 hover:bg-red-500/30 shadow-[0_0_16px_rgba(220,38,38,0.3)] disabled:opacity-50"
            >
              Sign Out
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-zinc-950 overflow-hidden">
      {/* Background FX — matches the dashboard theme */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top:[-20%] right:[-10%] w:[70%] h:[70%] bg-indigo-900/20 rounded-full blur-[120px]"></div>
        <div className="absolute bottom:[-20%] left:[-10%] w:[70%] h:[70%] bg-fuchsia-900/20 rounded-full blur-[120px]"></div>
        <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-[0.05]"></div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 w-full max-w-sm mx-4"
      >
        {/* Glow behind card */}
        <div className="absolute inset-0 bg-gradient-to-b from-indigo-500/10 to-transparent rounded-3xl blur-xl pointer-events-none"></div>

        <div className="relative bg-black/40 backdrop-blur-2xl border border-white/10 rounded-3xl p-8 shadow-2xl ring-1 ring-white/5 text-center">
          <motion.div
            className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-tr from-white/10 to-transparent border border-white/10 mb-5 shadow-lg"
            animate={{ scale: [1, 1.05, 1] }}
            transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
          >
            <Fingerprint className="w-8 h-8 text-indigo-300" />
          </motion.div>

          <h1 className="text-2xl font-bold text-white tracking-tight">
            FairFare is Locked
          </h1>
          <p className="text-white/40 text-sm mt-2">
            {hasPinSet() ? "Enter your 4-digit PIN to access your account." : "Touch your fingerprint to access your account."}
          </p>

          <AnimatePresence>
            {error && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="mt-4 flex items-center justify-center gap-2 p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-xs font-medium text-red-300"
              >
                <AlertCircle className="w-4 h-4" />
                {error}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Show PIN entry if user has PIN set up */}
          <AnimatePresence>
            {showPinEntry && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="mt-6"
              >
                <div className="flex justify-center gap-3 mb-4">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <input
                      key={i}
                      ref={(el) => { if (el) el.dataset.index = i; }}
                      type="text"
                      inputMode="numeric"
                      maxLength={1}
                      value={pinInput[i] || ""}
                      onChange={(e) => {
                        const digit = e.target.value.replace(/\D/g, "");
                        const newPin = pinInput.split("");
                        newPin[i] = digit;
                        setPinInput(newPin.join(""));
                        // Auto-advance to next input if a digit is entered
                        if (digit && i < 3) {
                          const nextInput = e.target.parentElement?.querySelector(`input[data-index="${i + 1}"]`);
                          nextInput?.focus();
                        }
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Backspace" && !pinInput[i] && i > 0) {
                          const prevInput = e.target.parentElement?.querySelector(`input[data-index="${i - 1}"]`);
                          prevInput?.focus();
                        } else if (e.key === "Enter" && pinInput.length === 4 && !attempting) {
                          handleUnlock();
                        }
                      }}
                      onFocus={(e) => e.target.select()}
                      className="w-12 h-12 text-center text-xl font-bold rounded-lg bg-zinc-800 border border-white/5 text-white focus:border-indigo-500 focus:outline-none transition-colors"
                    />
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <button
            onClick={() => {
              if (hasPinSet()) {
                if (showPinEntry) {
                  handleUnlock();
                } else {
                  setShowPinEntry(true);
                }
              } else {
                handleUnlock();
              }
            }}
            disabled={attempting || (hasPinSet() && showPinEntry && pinInput.length !== 4)}
            className={`w-full mt-6 overflow-hidden rounded-xl py-4 font-semibold text-sm tracking-wide transition-all duration-300 ${
              attempting
                ? "bg-white/10 text-white/30 cursor-wait"
                : hasPinSet()
                  ? "bg-amber-600 text-white hover:bg-amber-500 shadow-[0_0_20px_rgba(217,119,6,0.3)]"
                  : "bg-indigo-600 text-white hover:bg-indigo-500 shadow-[0_0_20px_rgba(79,70,229,0.4)]"
            }`}
          >
            {attempting ? "Verifying..." : hasPinSet() && showPinEntry
              ? "Verify PIN"
              : hasPinSet()
                ? "Enter PIN"
                : "Unlock with Fingerprint"}
          </button>

          {hasPinSet() && !showPinEntry && (
            <button
              onClick={handleUnlock}
              disabled={attempting}
              className="w-full mt-3 overflow-hidden rounded-xl py-3 font-semibold text-sm tracking-wide transition-all duration-300 bg-zinc-700/60 text-white hover:bg-zinc-600 disabled:opacity-50"
            >
              Use Fingerprint
            </button>
          )}

          <button
            onClick={() => setShowSignOutConfirm(true)}
            disabled={attempting}
            className="w-full mt-3 overflow-hidden rounded-xl py-3 font-semibold text-sm tracking-wide transition-all duration-300 bg-red-500/20 text-red-300 hover:bg-red-500/30 shadow-[0_0_16px_rgba(220,38,38,0.3)] disabled:opacity-50"
          >
            Sign out
          </button>

          {/* Sign out confirmation modal */}
          <AnimatePresence>
            {showSignOutConfirm && (
              <motion.div
                className="fixed inset-0 z-[300] flex items-center justify-center bg-black/60 backdrop-blur-sm"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                <motion.div
                  className="bg-zinc-900 border border-white/10 rounded-2xl p-6 w-[90%] max-w-sm text-center shadow-2xl"
                  initial={{ scale: 0.9, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.9, opacity: 0 }}
                  transition={{ duration: 0.2 }}
                >
                  <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-red-500/10 border border-red-500/20 mb-4">
                    <LogOut className="w-5 h-5 text-red-400" />
                  </div>
                  <h3 className="text-lg font-semibold text-white mb-2">
                    Confirm Sign Out
                  </h3>
                  <p className="text-zinc-400 text-sm mb-6">
                    This will remove app lock and require you to sign in again.
                  </p>

                  <div className="flex gap-3">
                    <button
                      onClick={() => setShowSignOutConfirm(false)}
                      className="flex-1 py-2.5 rounded-lg bg-zinc-800 text-zinc-300 hover:bg-zinc-700 transition"
                    >
                      Cancel
                    </button>

                    <button
                      onClick={handleSignOut}
                      disabled={attempting}
                      className="flex-1 py-2.5 rounded-lg bg-red-500/20 text-red-400 border border-red-500/30 hover:bg-red-500/30 transition disabled:opacity-50"
                    >
                      Sign Out
                    </button>
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </div>
  );
};

export default AppLockGate;