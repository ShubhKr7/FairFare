/**
 * Email input field. Controlled via props.
 */
export const EmailField = ({ value, onChange }) => (
  <div className="space-y-1">
    <label className="text-xs font-medium text-white/50 uppercase tracking-wider ml-1">
      Email
    </label>
    <input
      value={value}
      onChange={(e) => onChange(e.target.value.trim())}
      type="email"
      placeholder="name@example.com"
      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-white/20 focus:outline-none focus:bg-white/10 focus:border-white/20 transition-all"
    />
  </div>
);
