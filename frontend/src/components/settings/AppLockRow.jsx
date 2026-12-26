import { motion } from "framer-motion";
import { Fingerprint, Loader2, CheckCircle2 } from "lucide-react";
import { describeTimeout } from "../../hooks/settings/useSettingsStates";

// --- APP LOCK TOGGLE ROW ---
const AppLockRow = ({
  lockEnabled,
  lockBusy,
  lockTimeoutSec,
  handleToggleAppLock,
}) => (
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
);

export default AppLockRow;
