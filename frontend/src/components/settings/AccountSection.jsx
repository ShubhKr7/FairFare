import { motion } from "framer-motion";
import { User, KeyRound } from "lucide-react";
import SettingRow from "./SettingRow";

// --- ACCOUNT ---
const AccountSection = ({ user, navigate }) => (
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
);

export default AccountSection;
