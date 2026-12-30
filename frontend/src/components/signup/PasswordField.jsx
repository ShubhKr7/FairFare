import { FaEye, FaEyeSlash } from "react-icons/fa";

/**
 * Password input field with a show/hide toggle. Controlled via props.
 */
export const PasswordField = ({
  value,
  onChange,
  showPassword,
  onToggleShowPassword,
}) => (
  <div className="space-y-1">
    <label className="text-xs font-medium text-white/50 uppercase tracking-wider ml-1">
      Password
    </label>
    <div className="relative">
      <input
        value={value}
        onChange={(e) => onChange(e.target.value.trim())}
        type={showPassword ? "text" : "password"}
        placeholder="••••••••"
        className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-white/20 focus:outline-none focus:bg-white/10 focus:border-white/20 transition-all pr-10"
      />
      <button
        type="button"
        onClick={onToggleShowPassword}
        className="absolute right-3 top-1/2 -translate-y-1/2 text-white/30 hover:text-white/70 transition-colors"
      >
        {showPassword ? <FaEyeSlash size={16} /> : <FaEye size={16} />}
      </button>
    </div>
  </div>
);
