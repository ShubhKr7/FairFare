import { useNavigate } from "react-router-dom";
import Cookies from "js-cookie";
import { Helmet } from "react-helmet";

import { useSettingsStates } from "../hooks/settings/useSettingsStates";

import {
  useFetchLockState,
  useLockTimeout,
  usePinSetupController,
  useAppLockToggle,
  useSignOut,
} from "../controllers/settings";

import {
  BackgroundEffects,
  BackNavigation,
  SettingsCard,
  HeaderSection,
  AccountSection,
  SecuritySection,
  SessionSection,
  SignOutConfirmModal,
} from "../components/settings";

const Settings = () => {
  const navigate = useNavigate();
  const userId = Cookies.get("id");

  // --- STATE (all from custom hooks) ---
  const {
    useStoredUser: { user },
    useLockEnabled: { lockEnabled, setLockEnabled },
    useLockBusy: { lockBusy, setLockBusy },
    usePinInputs: { showPinSetup, setShowPinSetup, pinInput, setPinInput },
    useLockTimeoutSec: { lockTimeoutSec, setLockTimeoutSec },
    useSignOutConfirm: { showSignOutConfirm, setShowSignOutConfirm },
    useTimeoutSelect: { showTimeoutSelect, setShowTimeoutSelect },
  } = useSettingsStates();

  // --- DATA FETCHING ---
  const { fetchLockState } = useFetchLockState(setLockEnabled, setLockTimeoutSec);

  // --- CONTROLLERS ---
  const { handleLockTimeoutChange } = useLockTimeout(
    fetchLockState,
    setLockBusy,
    setLockTimeoutSec
  );

  const { handlePinSetup } = usePinSetupController(
    pinInput,
    setPinInput,
    setShowPinSetup,
    setLockBusy
  );

  const { handleToggleAppLock } = useAppLockToggle(
    lockEnabled,
    setLockEnabled,
    setLockBusy,
    fetchLockState
  );

  const { handleSignOut } = useSignOut(userId, setShowSignOutConfirm, navigate);

  // --- JSX ---
  return (
    <div className="relative bg-zinc-950 flex items-center justify-center min-h-screen overflow-hidden p-2 font-sans selection:bg-indigo-500/30 text-zinc-100">
      <Helmet>
        <title>FairFare | Settings</title>
        <meta name="description" content="Configure your FairFare account settings and preferences" />
        <link rel="canonical" href="https://fairfare-beta.vercel.app/settings" />
      </Helmet>
      <BackgroundEffects />

      {/* --- BACK NAVIGATION --- */}
      <BackNavigation navigate={navigate} />

      {/* --- MAIN CARD --- */}
      <SettingsCard>
        <HeaderSection user={user} />

        {/* --- ACCOUNT --- */}
        <AccountSection user={user} navigate={navigate} />

        {/* --- SECURITY --- */}
        <SecuritySection
          lockEnabled={lockEnabled}
          lockBusy={lockBusy}
          lockTimeoutSec={lockTimeoutSec}
          showTimeoutSelect={showTimeoutSelect}
          setShowTimeoutSelect={setShowTimeoutSelect}
          showPinSetup={showPinSetup}
          setShowPinSetup={setShowPinSetup}
          pinInput={pinInput}
          setPinInput={setPinInput}
          handleToggleAppLock={handleToggleAppLock}
          handleLockTimeoutChange={handleLockTimeoutChange}
          handlePinSetup={handlePinSetup}
        />

        {/* --- SESSION --- */}
        <SessionSection setShowSignOutConfirm={setShowSignOutConfirm} />
      </SettingsCard>

      {/* --- SIGN OUT CONFIRMATION --- */}
      <SignOutConfirmModal
        showSignOutConfirm={showSignOutConfirm}
        setShowSignOutConfirm={setShowSignOutConfirm}
        handleSignOut={handleSignOut}
      />
    </div>
  );
};

export default Settings;
