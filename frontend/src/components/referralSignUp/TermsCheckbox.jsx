/**
 * Terms & Privacy consent checkbox for the ReferralSignUp page.
 *
 * Mirrors the styling of the main signup page's consent checkbox.
 * Purely presentational: consent state arrives via `agreed` /
 * `onTermsToggle`. The two links are visual affordances for the
 * legal documents (the referral flow has no document modal).
 *
 * Props:
 *   - agreed
 *   - onTermsToggle
 *   - disabled
 */
export const TermsCheckbox = ({ agreed, onTermsToggle, disabled }) => (
  <div className="flex items-start gap-3 pt-2 group">
    <div className="relative flex items-center pt-0.5">
      <input
        id="terms"
        type="checkbox"
        checked={agreed}
        disabled={disabled}
        onChange={(e) => onTermsToggle?.(e.target.checked)}
        className="peer h-4 w-4 cursor-pointer appearance-none rounded border border-white/10 bg-white/5 transition-all checked:border-indigo-500 checked:bg-indigo-500 hover:border-white/30 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
      />
      <div className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-white opacity-0 transition-opacity peer-checked:opacity-100">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          className="h-3 w-3"
          viewBox="0 0 20 20"
          fill="currentColor"
        >
          <path
            fillRule="evenodd"
            d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
            clipRule="evenodd"
          />
        </svg>
      </div>
    </div>
    <label
      htmlFor="terms"
      className="text-xs text-white/40 cursor-pointer select-none leading-relaxed transition-colors group-hover:text-white/60"
    >
      By creating an account, I agree to the{" "}
      <span className="text-white/70 underline decoration-white/20 hover:decoration-white/80 transition-all">
        Privacy Policy
      </span>{" "}
      and{" "}
      <span className="text-white/70 underline decoration-white/20 hover:decoration-white/80 transition-all">
        Terms &amp; Conditions
      </span>
      .
    </label>
  </div>
);
