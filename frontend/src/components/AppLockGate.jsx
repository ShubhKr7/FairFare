import { useCallback, useEffect, useRef, useState } from "react";
import Cookies from "js-cookie";
import { Fingerprint, AlertCircle } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import {
  isAppLockEnabledSync,
  shouldLockNowSync,
  verifyAppLock,
  disableAppLock,
  updateLastActive,
  fetchAppLockState,
  clearAppLock,
  LAST_ACTIVE_KEY,
} from "../utils/appLock";

// Full-screen biometric gate. Rendered above the router in main.jsx so it
// covers every route (including /dash). It only activates when app lock is
// enabled, the user is signed in, and the configured "lock after" idle
// window has elapsed — not on every launch while the user has been active.
const AppLockGate = ({ children }) => {
  const [locked, setLocked] = useState(false);
  const [attempting, setAttempting] = useState(false);
  const [error, setError] = useState("");
  const [unlocked, setUnlocked] = useState(false);
  const [isInitializing, setIsInitializing] = useState(true);

  const gateActive = locked && !unlocked;

  // Single place that raises the gate (used by init, the idle watcher, and
  // the visibility listener), so "locked" and "unlocked" can't drift apart.
  const lockNow = useCallback(() => {
    setUnlocked(false);
    setLocked(true);
  }, []);

  // Initialize: fetch app lock state from the backend. A fresh page load
  // (reload / hard refresh) is treated as a new session, so when app lock is
  // enabled the gate ALWAYS locks - the idle timeout only governs re-locks
  // while the session stays active (idle watcher below).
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

      if (state !== null && state.appLockEnabled !== false && isAppLockEnabledSync()) {
        // Backend confirms the lock: on page load, ALWAYS require fingerprint.
        lockNow();
        // Start idle-timeout tracking from now if no timestamp exists yet.
        if (!localStorage.getItem(LAST_ACTIVE_KEY)) await updateLastActive();
      } else if (state === null && wasEnabledLocally) {
        // Backend unreachable: fall back to local state (fail-closed).
        lockNow();
      }
    };

    initializeGate().finally(() => setIsInitializing(false));
  }, [lockNow]);

  // When the user disables the lock from the settings page, drop the gate.
  useEffect(() => {
    const sync = () => {
      if (!isAppLockEnabledSync() || !Cookies.get("id") || !Cookies.get("authToken")) {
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
    try {
      const ok = await verifyAppLock();
      if (ok) {
        updateLastActive(); // restart the idle window from the unlock moment
        setUnlocked(true);
        setLocked(false);
      } else {
        setError("Fingerprint verification failed. Please try again.");
      }
    } catch {
      setError("Fingerprint verification failed. Please try again.");
    } finally {
      setAttempting(false);
    }
  }, []);

  const handleCannotAuthenticate = useCallback(async () => {
    setAttempting(true);
    setError("");
    try {
      // Disable app lock on backend (clears credential, enabled flag, etc.)
      await disableAppLock();
      // Clear localStorage
      clearAppLock();
      // Clear auth cookies - this forces re-login
      Cookies.remove("id");
      Cookies.remove("authToken");
      // Notify any listeners
      window.dispatchEvent(new Event("fairfare-applock-state"));
      // Redirect to login page
      window.location.href = "/login";
    } catch (err) {
      console.error("Failed to remove app lock:", err);
      setError("Failed to remove lock. Please try again.");
      setAttempting(false);
    }
  }, []);

  const handleEmergencyExit = () => {
    disableAppLock();
    window.dispatchEvent(new Event("fairfare-applock-state"));
  };

  // While initializing (fetching from backend), show children
  // The gate is only active when locked is true and not initializing
  if (isInitializing) {
    return children;
  }

  // Gate is active when locked and user is not yet unlocked
  if (!gateActive) return children;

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
            Touch your fingerprint to access your account.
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

          <button
            onClick={handleUnlock}
            disabled={attempting}
            className={`w-full mt-6 overflow-hidden rounded-xl py-4 font-semibold text-sm tracking-wide transition-all duration-300 ${
              attempting
                ? "bg-white/10 text-white/30 cursor-wait"
                : "bg-indigo-600 text-white hover:bg-indigo-500 shadow-[0_0_20px_rgba(79,70,229,0.4)]"
            }`}
          >
            {attempting ? "Verifying..." : "Unlock with Fingerprint"}
          </button>

          <button
            onClick={handleCannotAuthenticate}
            disabled={attempting}
            className="w-full mt-3 overflow-hidden rounded-xl py-3 font-semibold text-sm tracking-wide transition-all duration-300 bg-amber-600/80 text-white hover:bg-amber-500 shadow-[0_0_16px_rgba(217,119,6,0.3)] disabled:opacity-50"
          >
            {attempting ? "Please wait..." : "Cannot authenticate? Remove lock & sign in again"}
          </button>

          <button
            onClick={handleEmergencyExit}
            className="mt-4 text-xs font-medium text-zinc-600 hover:text-zinc-300 transition-colors"
          >
            Emergency: turn off app lock &amp; exit
          </button>
        </div>
      </motion.div>
    </div>
  );
};

export default AppLockGate;