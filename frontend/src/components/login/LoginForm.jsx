import { EmailField } from "./EmailField";
import { PasswordField } from "./PasswordField";
import { AuthLinks } from "./AuthLinks";
import { LoginSubmitButton } from "./LoginSubmitButton";
import { OrDivider } from "./OrDivider";
import { GoogleAuthButton } from "./GoogleAuthButton";

/**
 * The credentials form: email + password fields, quick links, the
 * submit button, and the Google alternative. Purely presentational —
 * every behaviour arrives through props.
 */
export const LoginForm = ({
  onSubmit,
  email,
  setEmail,
  password,
  setPassword,
  showPassword,
  onToggleShowPassword,
  loading,
  onGoogleAuth,
}) => (
  <form onSubmit={onSubmit} className="space-y-6">
    <EmailField value={email} onChange={setEmail} />
    <PasswordField
      value={password}
      onChange={setPassword}
      showPassword={showPassword}
      onToggleShowPassword={onToggleShowPassword}
    />
    <AuthLinks />
    <LoginSubmitButton loading={loading} />
    <OrDivider />
    <GoogleAuthButton onClick={onGoogleAuth} disabled={loading} />
  </form>
);
