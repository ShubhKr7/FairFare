import { motion } from "framer-motion";
import { ShieldOff } from "lucide-react";

// --- HEADER ---
const HeaderSection = ({ user }) => (
  <motion.div
    className="text-center mb-8"
    initial={{ opacity: 0, y: 15 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ delay: 0.25, duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
  >
    <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-tr from-white/10 to-transparent border border-white/10 mb-4 shadow-lg">
      <ShieldOff data-testid="shield-icon" className="w-6 h-6 text-indigo-300" />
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
);

export default HeaderSection;
