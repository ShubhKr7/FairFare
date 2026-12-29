/**
 * "OR" divider between the OTP form and the Google sign-up button.
 * Greys out once the OTP has been sent.
 *
 * Props:
 *   - dimmed
 */
export const OrDivider = ({ dimmed }) => (
  <div
    className={`relative flex items-center py-2 transition-all duration-500 ${dimmed
      ? "opacity-30 pointer-events-none grayscale"
      : "opacity-100"
    }`}
  >
    <div className="flex-grow border-t border-white/10"></div>
    <span className="flex-shrink-0 mx-4 text-white/30 text-xs font-medium uppercase tracking-widest">
      OR
    </span>
    <div className="flex-grow border-t border-white/10"></div>
  </div>
);
