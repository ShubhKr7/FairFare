/**
 * Step 2: OTP entry section — slides in after the verification code has
 * been sent. Accepts digits only (max 6).
 *
 * Props:
 *   - otp
 *   - onOtpChange(e)
 */
export const OtpVerification = ({ otp, onOtpChange }) => (
  <div className="animate-in slide-in-from-bottom-4 fade-in duration-500 pt-4 border-t border-white/10">
    <div className="flex items-center gap-2 mb-4">
      <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
      <span className="text-sm font-medium text-emerald-400">
        Verification Code Sent
      </span>
    </div>
    <div className="space-y-1">
      <label className="text-xs font-medium text-white/50 uppercase tracking-wider ml-1">
        Enter OTP
      </label>
      <input
        value={otp}
        onChange={onOtpChange}
        maxLength={6}
        type="text"
        placeholder="• • • • • •"
        className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white text-center tracking-[0.5em] font-mono text-lg placeholder-white/10 focus:outline-none focus:bg-white/10 focus:border-indigo-500/50 transition-all"
        autoFocus
      />
    </div>
  </div>
);
