// =============================================================================
// tests/unit/components/signup/index.test.js
// -----------------------------------------------------------------------------
// The components barrel must re-export every signup component by identity —
// the same instances as the source files — plus the two template arrays.
// =============================================================================

import { describe, it, expect } from "vitest";

import * as barrel from "../../../../src/components/signup";
import { AuroraBackground } from "../../../../src/components/signup/AuroraBackground";
import { BackButton } from "../../../../src/components/signup/BackButton";
import { SignupCard } from "../../../../src/components/signup/SignupCard";
import { SignupHeader } from "../../../../src/components/signup/SignupHeader";
import { SignupForm } from "../../../../src/components/signup/SignupForm";
import { UsernameField } from "../../../../src/components/signup/UsernameField";
import { EmailField } from "../../../../src/components/signup/EmailField";
import { PasswordField } from "../../../../src/components/signup/PasswordField";
import { TermsCheckbox } from "../../../../src/components/signup/TermsCheckbox";
import { OtpField } from "../../../../src/components/signup/OtpField";
import { SubmitButton } from "../../../../src/components/signup/SubmitButton";
import { AuthFooter } from "../../../../src/components/signup/AuthFooter";
import { OrDivider } from "../../../../src/components/signup/OrDivider";
import { GoogleAuthButton } from "../../../../src/components/signup/GoogleAuthButton";
import { LegalModal } from "../../../../src/components/signup/LegalModal";
import { ModalHeader } from "../../../../src/components/signup/ModalHeader";
import { ModalContent } from "../../../../src/components/signup/ModalContent";
import { ModalFooter } from "../../../../src/components/signup/ModalFooter";
import {
  PRIVACY_TEMPLATES,
  TERMS_TEMPLATES,
} from "../../../../src/components/signup/legalTemplates";

describe("components/signup barrel", () => {
  it("re-exports every component by identity", () => {
    expect(barrel.AuroraBackground).toBe(AuroraBackground);
    expect(barrel.BackButton).toBe(BackButton);
    expect(barrel.SignupCard).toBe(SignupCard);
    expect(barrel.SignupHeader).toBe(SignupHeader);
    expect(barrel.SignupForm).toBe(SignupForm);
    expect(barrel.UsernameField).toBe(UsernameField);
    expect(barrel.EmailField).toBe(EmailField);
    expect(barrel.PasswordField).toBe(PasswordField);
    expect(barrel.TermsCheckbox).toBe(TermsCheckbox);
    expect(barrel.OtpField).toBe(OtpField);
    expect(barrel.SubmitButton).toBe(SubmitButton);
    expect(barrel.AuthFooter).toBe(AuthFooter);
    expect(barrel.OrDivider).toBe(OrDivider);
    expect(barrel.GoogleAuthButton).toBe(GoogleAuthButton);
    expect(barrel.LegalModal).toBe(LegalModal);
    expect(barrel.ModalHeader).toBe(ModalHeader);
    expect(barrel.ModalContent).toBe(ModalContent);
    expect(barrel.ModalFooter).toBe(ModalFooter);
    expect(barrel.PRIVACY_TEMPLATES).toBe(PRIVACY_TEMPLATES);
    expect(barrel.TERMS_TEMPLATES).toBe(TERMS_TEMPLATES);
  });

  it("exposes exactly the twenty barrel entries", () => {
    expect(Object.keys(barrel).sort()).toEqual(
      [
        "AuroraBackground",
        "AuthFooter",
        "BackButton",
        "GoogleAuthButton",
        "LegalModal",
        "ModalContent",
        "ModalFooter",
        "ModalHeader",
        "OrDivider",
        "OtpField",
        "PRIVACY_TEMPLATES",
        "SignupCard",
        "SignupForm",
        "SignupHeader",
        "SubmitButton",
        "TERMS_TEMPLATES",
        "TermsCheckbox",
        "UsernameField",
        "EmailField",
        "PasswordField",
      ].sort()
    );
  });
});
