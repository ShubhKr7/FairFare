import { UsernameField } from "./UsernameField";
import { EmailField } from "./EmailField";
import { PasswordField } from "./PasswordField";
import { TermsCheckbox } from "./TermsCheckbox";
import { OtpField } from "./OtpField";
import { SubmitButton } from "./SubmitButton";
import { AuthFooter } from "./AuthFooter";
import { OrDivider } from "./OrDivider";
import { GoogleAuthButton } from "./GoogleAuthButton";

/**
 * The sign-up form: username/email/password fields, the terms checkbox,
 * the OTP section (once sent), the submit button, the footer links and
 * the Google alternative. Purely presentational — every behaviour
 * arrives through props.
 */
export const SignupForm = ({
  username,
  setUserName,
  checkingUsername,
  usernameAvailable,
  email,
  setEmail,
  password,
  setPassword,
  showPassword,
  onToggleShowPassword,
  agreed,
  setAgreed,
  onOpenPrivacy,
  onOpenTerms,
  otpSent,
  otp,
  setOtp,
  onSubmit,
  loading,
  onGoogleAuth,
}) => (
  <div className="space-y-5">
    {/* Step 1: User Details (Hide if OTP sent to focus on verification, or keep visible disabled) */}
    <div
      className={`space-y-4 transition-all duration-500 ${
        otpSent ? "opacity-50 pointer-events-none grayscale" : "opacity-100"
      }`}
    >
      <UsernameField
        value={username}
        onChange={setUserName}
        checkingUsername={checkingUsername}
        usernameAvailable={usernameAvailable}
      />
      <EmailField value={email} onChange={setEmail} />
      <PasswordField
        value={password}
        onChange={setPassword}
        showPassword={showPassword}
        onToggleShowPassword={onToggleShowPassword}
      />
      <TermsCheckbox
        agreed={agreed}
        onAgreeChange={setAgreed}
        onOpenPrivacy={onOpenPrivacy}
        onOpenTerms={onOpenTerms}
      />
    </div>

    {/* Step 2: OTP Verification (Slide in) */}
    {otpSent && <OtpField value={otp} onChange={setOtp} />}

    {/* Action Button */}
    <SubmitButton onClick={onSubmit} loading={loading} otpSent={otpSent} />

    {/* Footer */}
    <AuthFooter />

    {/* OR Divider */}
    <OrDivider dimmed={otpSent} />

    {/* Google Signup Button */}
    <GoogleAuthButton onClick={onGoogleAuth} disabled={loading || otpSent} />
  </div>
);
