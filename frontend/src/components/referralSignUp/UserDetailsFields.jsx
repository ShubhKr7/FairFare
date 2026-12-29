/**
 * Step 1 form: username (with live availability status), email, and
 * password fields. Greys out once the OTP has been sent.
 *
 * Props:
 *   - username, onUsernameChange
 *   - email, onEmailChange
 *   - password, onPasswordChange
 *   - showPassword, onToggleShowPassword
 *   - checkingUsername, usernameAvailable
 *   - prefilledEmail (true when ?email= matches the current value)
 *   - disabled (true once otpSent)
 */
import { FaEye, FaEyeSlash } from "react-icons/fa";

export const UserDetailsFields = ({
  username,
  onUsernameChange,
  email,
  onEmailChange,
  password,
  onPasswordChange,
  showPassword,
  onToggleShowPassword,
  checkingUsername,
  usernameAvailable,
  prefilledEmail,
  disabled,
}) => (
  <div
    className={`space-y-4 transition-all duration-500 ${disabled
      ? "opacity-50 pointer-events-none grayscale"
      : "opacity-100"
    }`}
  >
    {/* Full Name */}
    <div className="space-y-1">
      <label className="text-xs font-medium text-white/50 uppercase tracking-wider ml-1">
        Full Name
      </label>
      <input
        value={username}
        onChange={onUsernameChange}
        type="text"
        placeholder="John Doe"
        className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-white/20 focus:outline-none focus:bg-white/10 focus:border-white/20 transition-all"
      />
      {checkingUsername && (
        <p className="text-[11px] text-indigo-400/80 ml-1 transition-all">
          Checking availability...
        </p>
      )}
      {!checkingUsername && usernameAvailable === true && (
        <p className="text-[11px] text-emerald-400/90 ml-1 transition-all">
          ✓ Username is available
        </p>
      )}
      {!checkingUsername && usernameAvailable === false && (
        <p className="text-[11px] text-rose-400/90 ml-1 transition-all">
          ✗ Username already taken
        </p>
      )}
    </div>

    {/* Email */}
    <div className="space-y-1">
      <label className="text-xs font-medium text-white/50 uppercase tracking-wider ml-1">
        Email
      </label>
      <input
        value={email}
        onChange={onEmailChange}
        type="email"
        placeholder="name@example.com"
        className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-white/20 focus:outline-none focus:bg-white/10 focus:border-white/20 transition-all"
      />
      {prefilledEmail && (
        <p className="text-[10px] text-cyan-400/60 ml-1">
          Pre-filled from invitation link
        </p>
      )}
    </div>

    {/* Password */}
    <div className="space-y-1">
      <label className="text-xs font-medium text-white/50 uppercase tracking-wider ml-1">
        Password
      </label>
      <div className="relative">
        <input
          value={password}
          onChange={onPasswordChange}
          type={showPassword ? "text" : "password"}
          placeholder="••••••••"
          className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-white/20 focus:outline-none focus:bg-white/10 focus:border-white/20 transition-all pr-10"
        />
        <button
          onClick={onToggleShowPassword}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-white/30 hover:text-white/70 transition-colors"
        >
          {showPassword ? (
            <FaEyeSlash size={16} />
          ) : (
            <FaEye size={16} />
          )}
        </button>
      </div>
    </div>
  </div>
);
