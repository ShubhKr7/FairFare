/**
 * Full-name / username input with the real-time availability hint.
 * Controlled via props.
 */
export const UsernameField = ({
  value,
  onChange,
  checkingUsername,
  usernameAvailable,
}) => (
  <div className="space-y-1">
    <label className="text-xs font-medium text-white/50 uppercase tracking-wider ml-1">
      Full Name
    </label>
    <input
      value={value}
      onChange={(e) => onChange(e.target.value.trim())}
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
);
