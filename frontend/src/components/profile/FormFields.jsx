import { motion, AnimatePresence } from "framer-motion";
import { User, Mail, Lock, CreditCard } from "lucide-react";

const FormFields = ({
  profile,
  username,
  isUsernameAvailable,
  checkingUsername,
  upiError,
  handleChange,
  handleGenderChange,
  validateUpi,
}) => {
  return (
    <motion.form className="space-y-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4, duration: 0.4 }}>
      {/* Username Field */}
      <motion.div
        className="group space-y-2"
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: 0.45, duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      >
        <label className="text-xs font-bold text-zinc-500 uppercase tracking-widest ml-1">
          Display Name
        </label>
        <div className="relative transition-all duration-300 focus-within:transform focus-within:-translate-y-1">
          <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
            <User className="h-5 w-5 text-zinc-600 group-focus-within:text-zinc-100 transition-colors" />
          </div>
          <input
            type="text"
            name="username"
            value={profile.username}
            onChange={handleChange}
            className={`block w-full pl-12 pr-4 py-3 bg-zinc-900/40 border ${isUsernameAvailable
              ? "border-white/5 focus:border-indigo-500/50"
              : "border-red-500/30"
              } rounded-xl text-sm font-normal tracking-wide text-white placeholder-zinc-700 focus:bg-zinc-900/80 focus:outline-none transition-all shadow-inner`}
            placeholder="Choose a unique handle"
          />
          <AnimatePresence>
            {!isUsernameAvailable && (
              <motion.div
                className="absolute right-4 top-1/2 -translate-y-1/2 text-red-400 text-xs font-medium bg-red-500/10 px-2 py-1 rounded"
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                transition={{ duration: 0.2 }}
              >
                Taken
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>

      {/* Email Field (Read Only) */}
      <motion.div
        className="group space-y-2"
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: 0.5, duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      >
        <label className="text-xs font-bold text-zinc-500 uppercase tracking-widest ml-1 flex justify-between">
          <span>Digital ID</span>
        </label>
        <div className="relative opacity-60">
          <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
            <Mail className="h-5 w-5 text-zinc-600" />
          </div>
          <input
            type="email"
            value={profile.email}
            readOnly
            className="block w-full pl-12 pr-10 py-4 bg-zinc-900/20 border border-zinc-800 rounded-xl text-zinc-400 font-mono text-sm cursor-default focus:outline-none"
          />
          <div className="absolute inset-y-0 right-0 pr-4 flex items-center pointer-events-none">
            <Lock className="h-4 w-4 text-zinc-700" />
          </div>
        </div>
      </motion.div>

      {/* UPI Field */}
      <motion.div
        className="group space-y-2"
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: 0.55, duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      >
        <label className="text-xs font-bold text-zinc-500 uppercase tracking-widest ml-1 flex items-center gap-2">
          Payment Handle
        </label>
        <div className="relative transition-all duration-300 focus-within:transform focus-within:-translate-y-1">
          <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
            <CreditCard className="h-5 w-5 text-zinc-600 group-focus-within:text-zinc-100 transition-colors" />
          </div>
          <input
            type="text"
            name="upiId"
            value={profile.upiId}
            onChange={handleChange}
            onBlur={validateUpi}
            className={`block w-full pl-12 pr-4 py-3 bg-zinc-900/40 border ${upiError ? "border-red-500/50" : "border-white/5"} rounded-xl text-sm font-normal tracking-wide text-white placeholder-zinc-700 focus:border-indigo-500/50 focus:bg-zinc-900/80 focus:outline-none transition-all shadow-inner`}
            placeholder="name@ybl"
          />
        </div>
        {upiError && (
          <p className="text-red-400 text-xs font-medium mt-1 ml-1">
            {upiError}
          </p>
        )}
      </motion.div>
    </motion.form>
  );
};

export default FormFields;