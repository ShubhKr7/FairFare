import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import Cookies from "js-cookie";
import toast from "react-hot-toast";
import axios from "axios";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  User,
  Fingerprint,
  KeyRound,
  ShieldOff,
  LogOut,
  ChevronRight,
  CheckCircle2,
  XCircle,
  Loader2,
  Clock,
  Check,
} from "lucide-react";
import api from "../utils/api";
import { clearDashboardSnapshot } from "../utils/dashboardCache";
import {
  isAppLockEnabled,
  isAppLockSupported,
  registerAppLock,
  registerPin,
  disableAppLock,
  getLockTimeout,
  setLockTimeout,
  updateLastActive,
  clearAppLock,
  isPinSet,
  fetchAppLockState,
} from "../utils/appLock";

const API_BASE = import.meta.env.VITE_API_BASE_URL;

// "Lock after" choices, in seconds. Minimum is 10s — there is no
// "immediately" option, so the app stays open while the user is active.
const LOCK_TIMEOUT_OPTIONS = [
  { value: 10, label: "10 sec" },
  { value: 30, label: "30 sec" },
  { value: 60, label: "1 min" },
  { value: 300, label: "5 min" },
  { value: 900, label: "15 min" },
  { value: 1800, label: "30 min" },
];

const describeTimeout = (seconds) => {
  const found = LOCK_TIMEOUT_OPTIONS.find((o) => o.value === seconds);
  if (found) return found.label;
  if (seconds < 60) return `${seconds} sec`;
  if (seconds < 3600) return `${Math.round(seconds === 0 ? 0 : seconds / 60)} min`;
  return `${Math.round(seconds === 0 ? 0 : seconds / 3600)} hr`;
};

const handleScrollTop = () => {
  window.scrollTo({ top: 0, left: 0, behavior: "smooth" });
};

// One polished settings row
const SettingRow = ({
  icon: Icon,
  iconClass,
  title,
  subtitle,
  onClick,
  right,
  danger,
  disabled,
}) => (
  <button
    type="button"
    onClick={onClick}
    disabled={disabled}
    className={`group w-full flex items-center gap-4 p-4 rounded-2xl border transition-all duration-300 text-left ${
      disabled
        ? "border-white/5 bg-white/[0.02] opacity-60 cursor-not-allowed"
        : danger
        ? "border-red-500/15 bg-red-500/[0.04] hover:bg-red-500/10 hover:border-red-500/30"
        : "border-white/5 bg-white/[0.03] hover:bg-white/[0.06] hover:border-white/15"
    }`}
  >
    <div
      className={`shrink-0 w-11 h-11 rounded-xl flex items-center justify-center border ${iconClass}`}
    >
      <Icon className="w-5 h-5" />
    </div>
    <div className="flex-1 min-w-0">
      <p
        className={`text-sm font-semibold tracking-tight ${
          danger ? "text-red-300" : "text-white"
        }`}
      >
        {title}
      </p>
      {subtitle && <p className="text-xs text-zinc-500 mt-0.5 truncate">{subtitle}</p>}
    </div>
    {right}
    <ChevronRight
      className={`w-4 h-4 shrink-0 transition-all duration-300 group-hover:translate-x-1 ${
        danger ? "text-red-400/50 group-hover:text-red-300" : "text-zinc-600 group-hover:text-zinc-300"
      }`}
    />
  </button>
);

const Settings = () => {
  const navigate = useNavigate();
  const userId = Cookies.get("id");
  const user = JSON.parse(localStorage.getItem("user") || "{}");

  const [lockEnabled, setLockEnabled] = useState(false);
  const [lockSupported, setLockSupported] = useState(false);
  const [lockBusy, setLockBusy] = useState(false);
  const [showPinSetup, setShowPinSetup] = useState(false);
  const [pinInput, setPinInput] = useState("");
  // Default to 1 minute (60s) — that's the minimum user-friendly idle window.
  const [lockTimeoutSec, setLockTimeoutSec] = useState(60);
  const [showSignOutConfirm, setShowSignOutConfirm] = useState(false);
  const [showTimeoutSelect, setShowTimeoutSelect] = useState(false);

  const fetchLockState = useCallback(async () => {
    try {
      const enabled = await isAppLockEnabled();
      const supported = await isAppLockSupported();
      const timeout = await getLockTimeout();
      setLockEnabled(enabled);
      setLockSupported(supported);
      setLockTimeoutSec(timeout);
    } catch (err) {
      console.error("Failed to fetch lock state:", err);
    }
  }, [isAppLockEnabled, isAppLockSupported, getLockTimeout]);

  useEffect(() => {
    fetchAppLockState();
    fetchLockState();
  }, [fetchLockState, fetchAppLockState]);

  const handleLockTimeoutChange = async (seconds) => {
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
  };

  const handlePinSetup = async () => {
    if (!pinInput.match(/^\d{4}$/)) {
      toast.error("PIN must be a 4-digit number");
      return;
    }
    setLockBusy(true);
    const hadPin = isPinSet();
    try {
      await registerPin(pinInput);
      setShowPinSetup(false);
      setPinInput("");
      await fetchAppLockState();
      window.dispatchEvent(new Event("fairfare-applock-state"));
      toast.success(hadPin ? "PIN updated" : "PIN lock enabled");
    } catch (err) {
      toast.error("Failed to set up PIN. Please try again.");
    } finally {
      setLockBusy(false);
    }
  };

  const handleToggleAppLock = async () => {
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
    const pin = prompt('Enter a 4-digit PIN for backup authentication (required when setting up app lock):');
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
  };

  const handleSignOut = async () => {
    // Server-side revoke the long-lived JWT (best-effort; local cleanup
    // below always runs so the user is never stuck).
    const revoke = async () => {
      const token = Cookies.get("authToken");
      if (!token) return;
      await axios
        .post(`${API_BASE}/user/logout`, {}, {
          headers: { Authorization: `Bearer ${token}`, id: String(Cookies.get("id")) },
        })
        .catch(() => {});
    };

    if (!navigator.onLine) {
      await clearDashboardSnapshot(userId);
      Cookies.remove("id");
      Cookies.remove("authToken");
      Cookies.remove("last4");
      clearAppLock();
      localStorage.removeItem("user");
      setShowSignOutConfirm(false);
      navigate("/");
      toast.success("Signed out successfully");
      return;
    }
    try {
      await revoke();
      const response = await axios.post(`${API_BASE}/user/remove-fcm-token`, {
        userId,
      });
      if (response.status === 200) {
        await clearDashboardSnapshot(userId);
        Cookies.remove("id");
        Cookies.remove("authToken");
        Cookies.remove("last4");
        clearAppLock();
        localStorage.removeItem("user");
        setShowSignOutConfirm(false);
        navigate("/");
        toast.success("Signed out successfully");
      }
    } catch (error) {
      console.error("Sign out error", error);
      // Still clear local state so the user can sign out even if the server
      // call (FCM removal) failed.
      await clearDashboardSnapshot(userId);
      Cookies.remove("id");
      Cookies.remove("authToken");
      Cookies.remove("last4");
      clearAppLock();
      localStorage.removeItem("user");
      setShowSignOutConfirm(false);
      navigate("/");
      toast.success("Signed out locally; server session may remain.");
    }
  };

  return (
    <div className="relative bg-zinc-950 flex items-center justify-center min-h-screen overflow-hidden p-2 font-sans selection:bg-indigo-500/30 text-zinc-100">
      {/* --- BACKGROUND FX (matches profile / change-password) --- */}
      <div className="absolute inset-0 z-0 pointer-events-none">
        <div className="absolute top:[-10%] right:[20%] w:[500px] h:[500px] bg-indigo-900/10 rounded-full blur-[120px]"></div>
        <div className="absolute bottom:[-10%] left:[-10%] w:[400px] h:[400px] bg-fuchsia-900/10 rounded-full blur-[100px]"></div>
        <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-[0.03]"></div>
      </div>
      {/* --- BACK NAVIGATION --- */}
      <motion.button
        onClick={() => navigate(-1)}
        className="fixed top-6 left-6 z-50 group"
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        whileTap={{ scale: 0.9 }}
        whileHover={{ scale: 1.05 }}
      >
        <div className="relative p-3 rounded-full bg-zinc-900/50 backdrop-blur-md border border-white/10 shadow-xl hover:border-indigo-500/50 hover:bg-indigo-500/10 transition-all duration-300">
          <ArrowLeft className="h-5 w-5 text-zinc-400 group-hover:text-indigo-400 transition-colors" />
        </div>
      </motion.button>

      {/* --- MAIN CARD --- */}
      <motion.div
        initial={{ opacity: 0, rotateX: 8 }}
        animate={{ opacity: 1, rotateX: 0 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        style={{ perspective: 800 }}
        className="relative pt-4 md:pt-6 px-4 md:px-6 z-10 w-full max-w-2xl"
      >
        <div className="bg-zinc-900/40 backdrop-blur-2xl rounded-[2.5rem] shadow-2xl border border-white/5 overflow-hidden relative">
          {/* --- BANNER --- */}
          <motion.div
            className="relative h-28 md:h-36 bg-gradient-to-br from-slate-800 via-slate-900 to-black overflow-hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.1 }}
          >
            <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-10"></div>
            <div className="absolute inset-0 bg-gradient-to-br from-zinc-800/50 to-transparent"></div>
          </motion.div>

          <div className="px-6 sm:px-10 pb-8">
            {/* --- HEADER --- */}
            <motion.div
              className="text-center mb-8"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.25, duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            >
              <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-tr from-white/10 to-transparent border border-white/10 mb-4 shadow-lg">
                <ShieldOff className="w-6 h-6 text-indigo-300" />
              </div>
              <h2 className="text-2xl md:text-3xl font-bold text-white tracking-tight">
                Settings
              </h2>
              <p className="text-zinc-500 text-sm mt-1.5">
                {user.username
                  ? `Managing preferences for ${user.username}`
                  : "Manage your account preferences"}
              </p>
            </motion.div>

            {/* --- ACCOUNT --- */}
            <motion.div
              className="space-y-3 mb-8"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.35, duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            >
              <p className="text-xs font-bold text-zinc-500 uppercase tracking-widest ml-2">
                Account
              </p>

              <SettingRow
                icon={User}
                iconClass="bg-indigo-500/10 border-indigo-500/20 text-indigo-300"
                title="Profile"
                subtitle={user.email ? `Signed in as ${user.email}` : "Edit your profile"}
                onClick={() => navigate("/profile")}
              />

              <SettingRow
                icon={KeyRound}
                iconClass="bg-violet-500/10 border-violet-500/20 text-violet-300"
                title="Forgot Password"
                subtitle="Reset your password with a verification code"
                onClick={() => navigate("/change-password")}
              />
            </motion.div>

            {/* --- SECURITY --- */}
            <motion.div
              className="space-y-3 mb-8"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.45, duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            >
              <p className="text-xs font-bold text-zinc-500 uppercase tracking-widest ml-2">
                Security
              </p>

              <div
                className={`group w-full flex items-center gap-4 p-4 rounded-2xl border transition-all duration-300 ${
                  lockEnabled
                    ? "border-emerald-500/20 bg-emerald-500/[0.05]"
                    : "border-white/5 bg-white/[0.03] hover:bg-white/[0.06] hover:border-white/15"
                }`}
              >
                <div
                  className={`shrink-0 w-11 h-11 rounded-xl flex items-center justify-center border ${
                    lockEnabled
                      ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-300"
                      : "bg-indigo-500/10 border-indigo-500/20 text-indigo-300"
                  }`}
                >
                  <Fingerprint className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-white tracking-tight">
                    App Lock (Fingerprint/PIN)
                  </p>
                  <p className="text-xs text-zinc-500 mt-0.5">
                    {lockEnabled
                      ? `Enabled — FairFare locks after ${describeTimeout(lockTimeoutSec)}`
                      : "Require a fingerprint or PIN to open FairFare"}
                  </p>
                </div>
                {lockBusy ? (
                  <Loader2 className="w-5 h-5 animate-spin text-zinc-400 shrink-0" />
                ) : (
                  <button
                    type="button"
                    onClick={handleToggleAppLock}
                    aria-label={lockEnabled ? "Disable app lock" : "Enable app lock"}
                    className={`relative shrink-0 w-12 h-7 rounded-full transition-all duration-300 border ${
                      lockEnabled
                        ? "bg-emerald-500/80 border-emerald-400/50 shadow-[0_0_16px_rgba(16,185,129,0.4)]"
                        : "bg-zinc-800 border-zinc-700 hover:border-zinc-500"
                    }`}
                  >
                    <motion.span
                      className="absolute top-0.5 w-6 h-6 rounded-full bg-white shadow-md"
                      animate={{ left: lockEnabled ? "calc(100% - 1.625rem)" : "0.125rem" }}
                      transition={{ type: "spring", stiffness: 500, damping: 30 }}
                    />
                  </button>
                )}
                {lockEnabled && (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                )}
              </div>

              {/* Timeout Selector - only shown when lock is enabled */}
              {lockEnabled && (
                <motion.div
                  className="space-y-3"
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.55, duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                >
                  <p className="text-xs font-bold text-zinc-500 uppercase tracking-widest ml-2">
                    Lock Timeout
                  </p>

                  <SettingRow
                    icon={Clock}
                    iconClass="bg-cyan-500/10 border-cyan-500/20 text-cyan-300"
                    title="Lock after"
                    subtitle={describeTimeout(lockTimeoutSec)}
                    onClick={() => setShowTimeoutSelect(true)}
                    right={
                      <div className="text-xs text-zinc-400 bg-white/5 px-2 py-0.5 rounded-md">
                        {describeTimeout(lockTimeoutSec)}
                      </div>
                    }
                  />
                </motion.div>
              )}

              {/* Timeout Selection Modal */}
              <AnimatePresence>
                {showTimeoutSelect && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className="overflow-hidden mt-3"
                  >
                    <div className="bg-zinc-900/40 backdrop-blur-2xl rounded-2xl border border-white/10 p-4">
                      <p className="text-xs font-bold text-zinc-500 uppercase tracking-widest mb-3">
                        Select lock timeout
                      </p>
                      <div className="space-y-2">
                        {LOCK_TIMEOUT_OPTIONS.map((option) => (
                          <button
                            key={option.value}
                            onClick={() => {
                              handleLockTimeoutChange(option.value);
                              setShowTimeoutSelect(false);
                            }}
                            className="w-full text-left px-3 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-zinc-200 text-sm transition-colors flex items-center justify-between"
                          >
                            <span>{option.label}</span>
                            {lockTimeoutSec === option.value && (
                              <Check className="w-4 h-4 text-cyan-400" />
                            )}
                          </button>
                        ))}
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* PIN Setup Section */}
              {!showPinSetup && (
                <SettingRow
                  icon={KeyRound}
                  iconClass="bg-amber-500/10 border-amber-500/20 text-amber-300"
                  title={isPinSet() ? "Change 4-digit PIN" : "Set up 4-digit PIN"}
                  subtitle={isPinSet() ? "Change your backup PIN" : "Set up PIN as backup authentication"}
                  onClick={() => setShowPinSetup(true)}
                  disabled={!lockEnabled}
                />
              )}

              <AnimatePresence>
                {showPinSetup && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className="overflow-hidden"
                  >
                    <div className="p-4 rounded-xl bg-white/[0.05] border border-white/10 mt-2">
                      <div className="flex gap-2 mb-3">
                        {Array.from({ length: 4 }).map((_, i) => (
                          <input
                            key={i}
                            ref={(el) => { if (el) el.dataset.index = i; }}
                            type="text"
                            inputMode="numeric"
                            maxLength={1}
                            value={pinInput[i] || ""}
                            onChange={(e) => {
                              const digit = e.target.value.replace(/\D/g, "").slice(-1);
                              const newPin = pinInput.split('');
                              newPin[i] = digit;
                              setPinInput(newPin.join(''));
                              if (digit && i < 3) {
                                const nextInput = e.target.parentElement?.querySelector(`input[data-index="${i + 1}"]`);
                                nextInput?.focus();
                              }
                            }}
                            onKeyDown={(e) => {
                              if (e.key === "Backspace" && !pinInput[i] && i > 0) {
                                const prevInput = e.target.parentElement?.querySelector(`input[data-index="${i - 1}"]`);
                                prevInput?.focus();
                              } else if (e.key === "Enter" && pinInput.length === 4 && !lockBusy) {
                                handlePinSetup();
                              }
                            }}
                            onFocus={(e) => e.target.select()}
                            className="w-12 h-12 text-center text-xl font-bold rounded-lg bg-zinc-800 border border-white/5 text-white focus:border-amber-500 focus:outline-none transition-colors"
                          />
                        ))}
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => setShowPinSetup(false)}
                          className="flex-1 py-2.5 rounded-lg bg-zinc-800 text-zinc-300 hover:bg-zinc-700 transition"
                        >
                          Cancel
                        </button>
                        <button
                          onClick={handlePinSetup}
                          disabled={pinInput.length !== 4 || lockBusy}
                          className="flex-1 py-2.5 rounded-lg bg-amber-600/80 text-white hover:bg-amber-500 transition disabled:opacity-50"
                        >
                          {lockBusy ? (isPinSet() ? "Updating..." : "Setting up...") : (isPinSet() ? "Change PIN" : "Set PIN")}
                        </button>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {!lockEnabled && (
                <p className="text-xs text-zinc-600 ml-2 -mt-1">
                  <ShieldOff className="inline w-3.5 mt-2 h-3.5 mr-1 -mt-0.5" />
                  App lock requires setup before use. Enable it above to get started.
                </p>
              )}
            </motion.div>

            {/* --- SESSION --- */}
            <motion.div
              className="space-y-3"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.55, duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            >
              <p className="text-xs font-bold text-zinc-500 uppercase tracking-widest ml-2">
                Session
              </p>

              <SettingRow
                icon={LogOut}
                iconClass="bg-red-500/10 border-red-500/20 text-red-300"
                title="Sign Out"
                subtitle="End your session on this device"
                onClick={() => setShowSignOutConfirm(true)}
                danger
              />
            </motion.div>
          </div>
        </div>
      </motion.div>

      {/* --- SIGN OUT CONFIRMATION --- */}
      <AnimatePresence>
        {showSignOutConfirm && (
          <motion.div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm"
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
                Are you sure you want to sign out of your account?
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
                  className="flex-1 py-2.5 rounded-lg bg-red-500/20 text-red-400 border border-red-500/30 hover:bg-red-500/30 transition"
                >
                  Sign Out
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Settings;