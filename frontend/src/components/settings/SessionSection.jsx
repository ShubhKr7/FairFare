import { motion } from "framer-motion";
import { LogOut } from "lucide-react";
import SettingRow from "./SettingRow";

// --- SESSION ---
const SessionSection = ({ setShowSignOutConfirm }) => (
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
);

export default SessionSection;
