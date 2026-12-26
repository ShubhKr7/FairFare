import { motion, AnimatePresence } from "framer-motion";
import { Clock, Check } from "lucide-react";
import SettingRow from "./SettingRow";
import {
  LOCK_TIMEOUT_OPTIONS,
  describeTimeout,
} from "../../hooks/settings/useSettingsStates";

// --- TIMEOUT SELECTOR (row + collapsible option list) ---
const TimeoutSelector = ({
  lockTimeoutSec,
  showTimeoutSelect,
  setShowTimeoutSelect,
  handleLockTimeoutChange,
}) => (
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
  </motion.div>
);

export default TimeoutSelector;
