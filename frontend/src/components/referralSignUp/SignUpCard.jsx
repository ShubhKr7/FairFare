import { motion } from "framer-motion";
import { SignUpHeader } from "./SignUpHeader";
import { UserDetailsFields } from "./UserDetailsFields";
import { OtpVerification } from "./OtpVerification";
import { PrimaryActionButton } from "./PrimaryActionButton";
import { AuthFooter } from "./AuthFooter";
import { OrDivider } from "./OrDivider";
import { GoogleAuthButton } from "./GoogleAuthButton";
import { TermsCheckbox } from "./TermsCheckbox";

/**
 * Main card: The Portal — glowing card containing the sign-up header,
 * user details form, OTP section, action button, footer and Google
 * button. Purely presentational; all behaviour arrives via formProps.
 *
 * formProps:
 *   - username, onUsernameChange
 *   - email, onEmailChange
 *   - password, onPasswordChange
 *   - showPassword, onToggleShowPassword
 *   - checkingUsername, usernameAvailable
 *   - prefilledEmail
 *   - otp, onOtpChange
 *   - otpSent
 *   - onPrimaryAction
 *   - loading
 *   - agreed
 *   - onTermsToggle
 *   - onGoogleAuth
 */
export const SignUpCard = ({ formProps }) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: [0, 0.4, 0.15, 1], y: 0 }}
    transition={{ duration: 0.7, ease: "easeOut", delay: 0.1 }}
    className="relative z-10 w-full max-w-md p-4"
  >
    {/* Glow behind card */}
    <div className="absolute inset-0 bg-gradient-to-b from-indigo-500/10 to-transparent rounded-3xl blur-xl opacity-50 pointer-events-none"></div>

    <div className="relative bg-black/40 backdrop-blur-2xl border border-white/10 rounded-3xl p-8 md:p-10 shadow-2xl ring-1 ring-white/5">
      {/* Header */}
      <SignUpHeader />

      <div className="space-y-5">
        {/* Step 1: User Details (Hide if OTP sent to focus on verification, or keep visible disabled) */}
        <UserDetailsFields
          username={formProps.username}
          onUsernameChange={formProps.onUsernameChange}
          email={formProps.email}
          onEmailChange={formProps.onEmailChange}
          password={formProps.password}
          onPasswordChange={formProps.onPasswordChange}
          showPassword={formProps.showPassword}
          onToggleShowPassword={formProps.onToggleShowPassword}
          checkingUsername={formProps.checkingUsername}
          usernameAvailable={formProps.usernameAvailable}
          prefilledEmail={formProps.prefilledEmail}
          disabled={formProps.otpSent}
        />

        {/* Step 2: OTP Verification (Slide in) */}
        {formProps.otpSent && (
          <OtpVerification
            otp={formProps.otp}
            onOtpChange={formProps.onOtpChange}
          />
        )}

        {/* Action Button */}
        <PrimaryActionButton
          onClick={formProps.onPrimaryAction}
          loading={formProps.loading}
          otpSent={formProps.otpSent}
        />

        {/* Terms & Privacy consent */}
        <TermsCheckbox
          agreed={formProps.agreed}
          onTermsToggle={formProps.onTermsToggle}
          disabled={formProps.otpSent}
        />

        {/* Footer */}
        <AuthFooter />

        {/* OR Divider */}
        <OrDivider dimmed={formProps.otpSent} />

        {/* Google Signup Button */}
        <GoogleAuthButton
          onClick={formProps.onGoogleAuth}
          disabled={formProps.loading || formProps.otpSent}
        />
      </div>
    </div>
  </motion.div>
);
