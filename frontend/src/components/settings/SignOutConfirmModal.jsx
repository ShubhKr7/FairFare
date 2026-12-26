import { motion, AnimatePresence } from "framer-motion";
import { LogOut } from "lucide-react";

// --- SIGN OUT CONFIRMATION MODAL ---
const SignOutConfirmModal = ({
  showSignOutConfirm,
  setShowSignOutConfirm,
  handleSignOut,
}) => (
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
);

export default SignOutConfirmModal;
