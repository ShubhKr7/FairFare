import { motion, AnimatePresence } from "framer-motion";
import { KeyRound } from "lucide-react";
import { isPinSet } from "../../utils/appLock";
import SettingRow from "./SettingRow";

// --- PIN SETUP (row + collapsible 4-digit input panel) ---
const PinSetup = ({
  lockEnabled,
  showPinSetup,
  setShowPinSetup,
  pinInput,
  setPinInput,
  lockBusy,
  handlePinSetup,
}) => {
  const hasPin = isPinSet();

  return (
    <>
      {!showPinSetup && (
        <SettingRow
          icon={KeyRound}
          iconClass="bg-amber-500/10 border-amber-500/20 text-amber-300"
          title={hasPin ? "Change 4-digit PIN" : "Set up 4-digit PIN"}
          subtitle={hasPin ? "Change your backup PIN" : "Set up PIN as backup authentication"}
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
                    ref={(el) => {
                      if (el) el.dataset.index = i;
                    }}
                    type="text"
                    inputMode="numeric"
                    maxLength={1}
                    value={pinInput[i] || ""}
                    onChange={(e) => {
                      const digit = e.target.value.replace(/\D/g, "").slice(-1);
                      const newPin = pinInput.split("");
                      newPin[i] = digit;
                      setPinInput(newPin.join(""));
                      if (digit && i < 3) {
                        const nextInput =
                          e.target.parentElement?.querySelector(
                            `input[data-index="${i + 1}"]`
                          );
                        nextInput?.focus();
                      }
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Backspace" && !pinInput[i] && i > 0) {
                        const prevInput =
                          e.target.parentElement?.querySelector(
                            `input[data-index="${i - 1}"]`
                          );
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
                  {lockBusy
                    ? hasPin
                      ? "Updating..."
                      : "Setting up..."
                    : hasPin
                    ? "Change PIN"
                    : "Set PIN"}
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default PinSetup;
