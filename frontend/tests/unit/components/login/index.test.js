// @vitest-environment jsdom
// =============================================================================
// tests/unit/components/login/index.test.js
// -----------------------------------------------------------------------------
// Barrel export tests for the login components: every re-export must be the
// same component that the source module defines.
// =============================================================================

import { describe, it, expect } from "vitest";
import {
  AuroraBackground,
  BackButton,
  LoginHeader,
  EmailField,
  PasswordField,
  AuthLinks,
  LoginSubmitButton,
  OrDivider,
  GoogleAuthButton,
  LoginForm,
  LoginCard,
} from "../../../../src/components/login";
import { AuroraBackground as sourceAurora } from "../../../../src/components/login/AuroraBackground";
import { BackButton as sourceBack } from "../../../../src/components/login/BackButton";
import { LoginHeader as sourceHeader } from "../../../../src/components/login/LoginHeader";
import { EmailField as sourceEmail } from "../../../../src/components/login/EmailField";
import { PasswordField as sourcePassword } from "../../../../src/components/login/PasswordField";
import { AuthLinks as sourceLinks } from "../../../../src/components/login/AuthLinks";
import { LoginSubmitButton as sourceSubmit } from "../../../../src/components/login/LoginSubmitButton";
import { OrDivider as sourceDivider } from "../../../../src/components/login/OrDivider";
import { GoogleAuthButton as sourceGoogle } from "../../../../src/components/login/GoogleAuthButton";
import { LoginForm as sourceForm } from "../../../../src/components/login/LoginForm";
import { LoginCard as sourceCard } from "../../../../src/components/login/LoginCard";

describe("components/login barrel", () => {
  it("re-exports every login component from its source module", () => {
    expect(AuroraBackground).toBe(sourceAurora);
    expect(BackButton).toBe(sourceBack);
    expect(LoginHeader).toBe(sourceHeader);
    expect(EmailField).toBe(sourceEmail);
    expect(PasswordField).toBe(sourcePassword);
    expect(AuthLinks).toBe(sourceLinks);
    expect(LoginSubmitButton).toBe(sourceSubmit);
    expect(OrDivider).toBe(sourceDivider);
    expect(GoogleAuthButton).toBe(sourceGoogle);
    expect(LoginForm).toBe(sourceForm);
    expect(LoginCard).toBe(sourceCard);
  });
});
