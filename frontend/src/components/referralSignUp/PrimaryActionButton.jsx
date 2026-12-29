/**
 * Primary action button — toggles between "Send Verification Code" and
 * "Verify & Complete" depending on whether the OTP has been sent.
 *
 * Props:
 *   - onClick
 *   - loading
 *   - otpSent
 */
export const PrimaryActionButton = ({ onClick, loading, otpSent }) => (
  <button
    onClick={onClick}
    disabled={loading}
    className={`relative w-full overflow-hidden rounded-xl py-4 font-semibold text-sm tracking-wide transition-all duration-300 mt-2
      ${loading
        ? "bg-white/10 text-white/30 cursor-wait"
        : otpSent
          ? "bg-indigo-600 text-white hover:bg-indigo-500 shadow-[0_0_20px_rgba(79,70,229,0.4)]"
          : "bg-white text-black hover:bg-white/90 shadow-[0_0_20px_rgba(255,255,255,0.3)]"
      }`}
  >
    <span className="relative z-10">
      {loading
        ? "Processing..."
        : otpSent
          ? "Verify & Complete"
          : "Send Verification Code"}
    </span>
  </button>
);
