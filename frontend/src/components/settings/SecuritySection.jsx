import { motion } from "framer-motion";
import { ShieldOff } from "lucide-react";
import AppLockRow from "./AppLockRow";
import TimeoutSelector from "./TimeoutSelector";
import PinSetup from "./PinSetup";

// --- SECURITY (app lock toggle + timeout selector + PIN setup) ---
const SecuritySection = ({
  lockEnabled,
  lockBusy,
  lockTimeoutSec,
  showTimeoutSelect,
  setShowTimeoutSelect,
  showPinSetup,
  setShowPinSetup,
  pinInput,
  setPinInput,
  handleToggleAppLock,
  handleLockTimeoutChange,
  handlePinSetup,
}) => (
  <motion.div
    className="space-y-3 mb-8"
    initial={{ opacity: 0, y: 15 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ delay: 0.45, duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
  >
    <p className="text-xs font-bold text-zinc-500 uppercase tracking-widest ml-2">
      Security
    </p>

    <AppLockRow
      lockEnabled={lockEnabled}
      lockBusy={lockBusy}
      lockTimeoutSec={lockTimeoutSec}
      handleToggleAppLock={handleToggleAppLock}
    />

    {lockEnabled && (
      <TimeoutSelector
        lockTimeoutSec={lockTimeoutSec}
        showTimeoutSelect={showTimeoutSelect}
        setShowTimeoutSelect={setShowTimeoutSelect}
        handleLockTimeoutChange={handleLockTimeoutChange}
      />
    )}

    <PinSetup
      lockEnabled={lockEnabled}
      showPinSetup={showPinSetup}
      setShowPinSetup={setShowPinSetup}
      pinInput={pinInput}
      setPinInput={setPinInput}
      lockBusy={lockBusy}
      handlePinSetup={handlePinSetup}
    />

    {!lockEnabled && (
      <p className="text-xs text-zinc-600 ml-2 -mt-1">
        <ShieldOff className="inline w-3.5 mt-2 h-3.5 mr-1 -mt-0.5" />
        App lock requires setup before use. Enable it above to get started.
      </p>
    )}
  </motion.div>
);

export default SecuritySection;
