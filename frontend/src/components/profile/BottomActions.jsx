import { motion } from "framer-motion";
import { FaSignOutAlt } from "react-icons/fa";

const BottomActions = ({
  profile,
  upiError,
  uploading,
  isUsernameAvailable,
  checkingUsername,
  handleSubmit,
  handleSignOutConfirm,
  navigate,
}) => {
  const isDisabled = !profile.upiId || !!upiError || uploading || !profile.gender || !isUsernameAvailable || checkingUsername;

  return (
    <motion.div
      className="pt-4 flex flex-col gap-4"
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.6, duration: 0.4 }}
    >
      {!profile.gender && (
        <p className="text-red-400 text-xs text-center font-bold uppercase tracking-wider animate-pulse">
          ⚠️ Select Gender to Unlock Exit
        </p>
      )}
      <motion.button
        type="submit"
        form="profile-form"
        disabled={isDisabled}
        className={`w-full py-4 rounded-xl font-bold text-sm uppercase tracking-widest shadow-xl transition-all duration-300 ${
          isDisabled
            ? "bg-zinc-800 text-zinc-600 cursor-not-allowed border border-white/5"
            : "bg-indigo-400/70 text-zinc-950 hover:bg-white hover:shadow-zinc-500/10"
        }`}
        whileTap={isDisabled ? {} : { scale: 0.97 }}
        whileHover={isDisabled ? {} : { scale: 1.02 }}
      >
        {uploading ? (
          <span className="flex items-center justify-center gap-2">
            <motion.span
              className="w-4 h-4 border-2 border-zinc-400 border-t-zinc-800 rounded-full"
              animate={{ rotate: 360 }}
              transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
            />
            Processing...
          </span>
        ) : (
          "Update Profile"
        )}
      </motion.button>

      <motion.button
        type="button"
        onClick={handleSignOutConfirm}
        className="w-full py-3 rounded-xl font-semibold text-sm uppercase tracking-widest bg-red-500/10 text-red-400 border border-red-500/20 hover:bg-red-500/20 transition-all duration-300 flex items-center justify-center gap-2"
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.97 }}
      >
        <FaSignOutAlt className="text-sm" />
        Sign Out
      </motion.button>

      <motion.button
        type="button"
        onClick={() => navigate("/change-password")}
        className="text-xs font-medium text-zinc-600 hover:text-zinc-300 transition-colors text-center"
        whileHover={{ scale: 1.03 }}
        whileTap={{ scale: 0.97 }}
      >
        Change Password?
      </motion.button>
    </motion.div>
  );
};

export default BottomActions;