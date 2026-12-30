// =============================================================================
// tests/unit/components/referralSignUp/index.test.js
// -----------------------------------------------------------------------------
// The components barrel must re-export every referralSignUp component by
// identity — the same function instances as the source files.
// =============================================================================

import { describe, it, expect } from "vitest";

import * as barrel from "../../../../src/components/referralSignUp";
import { AuroraBackground } from "../../../../src/components/referralSignUp/AuroraBackground";
import { BackButton } from "../../../../src/components/referralSignUp/BackButton";
import { SignUpHeader } from "../../../../src/components/referralSignUp/SignUpHeader";
import { UserDetailsFields } from "../../../../src/components/referralSignUp/UserDetailsFields";
import { OtpVerification } from "../../../../src/components/referralSignUp/OtpVerification";
import { PrimaryActionButton } from "../../../../src/components/referralSignUp/PrimaryActionButton";
import { AuthFooter } from "../../../../src/components/referralSignUp/AuthFooter";
import { OrDivider } from "../../../../src/components/referralSignUp/OrDivider";
import { GoogleAuthButton } from "../../../../src/components/referralSignUp/GoogleAuthButton";
import { TermsCheckbox } from "../../../../src/components/referralSignUp/TermsCheckbox";
import { SignUpCard } from "../../../../src/components/referralSignUp/SignUpCard";

describe("components/referralSignUp barrel", () => {
  it("re-exports every component by identity", () => {
    expect(barrel.AuroraBackground).toBe(AuroraBackground);
    expect(barrel.BackButton).toBe(BackButton);
    expect(barrel.SignUpHeader).toBe(SignUpHeader);
    expect(barrel.UserDetailsFields).toBe(UserDetailsFields);
    expect(barrel.OtpVerification).toBe(OtpVerification);
    expect(barrel.PrimaryActionButton).toBe(PrimaryActionButton);
    expect(barrel.AuthFooter).toBe(AuthFooter);
    expect(barrel.OrDivider).toBe(OrDivider);
    expect(barrel.GoogleAuthButton).toBe(GoogleAuthButton);
    expect(barrel.TermsCheckbox).toBe(TermsCheckbox);
    expect(barrel.SignUpCard).toBe(SignUpCard);
  });

  it("exposes exactly the eleven referralSignUp components", () => {
    expect(Object.keys(barrel).sort()).toEqual(
      [
        "AuroraBackground",
        "AuthFooter",
        "BackButton",
        "GoogleAuthButton",
        "OrDivider",
        "OtpVerification",
        "PrimaryActionButton",
        "SignUpCard",
        "SignUpHeader",
        "TermsCheckbox",
        "UserDetailsFields",
      ].sort()
    );
  });
});
