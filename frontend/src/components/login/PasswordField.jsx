import { motion } from "framer-motion";
import { FaEye, FaEyeSlash } from "react-icons/fa";

/**
 * Password input field with a show/hide toggle. Controlled via props.
 */
export const PasswordField = ({ value, onChange, showPassword, onToggleShowPassword }) => {
  const { type, toggleLabel, ToggleIcon } = showPassword
    ? { type: "text", toggleLabel: "Hide password", ToggleIcon: FaEyeSlash }
    : { type: "password", toggleLabel: "Show password", ToggleIcon: FaEye };

  return (
    <motion.div
      initial={{ opacity: 0, x: -25 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1], delay: 0.6 }}
      className="space-y-1"
    >
      <label className="text-xs font-medium text-white/50 uppercase tracking-wider ml-1">
        Password
      </label>
      <div className="relative group">
        <input
          name="password"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          type={type}
          placeholder="••••••••"
          className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3.5 text-white placeholder-white/20 focus:outline-none focus:bg-white/10 focus:border-white/20 transition-all duration-300 pr-12"
        />
        <button
          type="button"
          onClick={onToggleShowPassword}
          aria-label={toggleLabel}
          className="absolute right-4 top-1/2 -translate-y-1/2 text-white/30 hover:text-white/70 transition-colors"
        >
          <ToggleIcon size={18} />
        </button>
      </div>
    </motion.div>
  );
};
