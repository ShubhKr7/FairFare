import { useCallback } from "react";
import toast from "react-hot-toast";
import { registerPin, fetchAppLockState, isPinSet } from "../../utils/appLock";

export const usePinSetupController = (
  pinInput,
  setPinInput,
  setShowPinSetup,
  setLockBusy
) => {
  const handlePinSetup = useCallback(async () => {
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
  }, [pinInput, setPinInput, setShowPinSetup, setLockBusy]);

  return { handlePinSetup };
};
