// @vitest-environment jsdom
// =============================================================================
// tests/unit/components/signup/SignupForm.test.jsx
// -----------------------------------------------------------------------------
// The sign-up form. Every child is mocked to a data-testid div so the test
// only asserts the wiring: which props reach which child, and how the
// otpSent flag reshapes the tree (dim step 1, add the OTP field, dim the
// divider, disable Google).
// =============================================================================

import { describe, it, expect, vi } from "vitest";
import React from "react";
import { render, screen } from "@testing-library/react";

// Capture the props each mocked child receives.
const captured = {
  username: null,
  email: null,
  password: null,
  terms: null,
  otp: null,
  submit: null,
  google: null,
  divider: null,
};

vi.mock("../../../../src/components/signup/UsernameField", () => ({
  UsernameField: (props) => {
    captured.username = props;
    return React.createElement("div", { "data-testid": "username-field" });
  },
}));

vi.mock("../../../../src/components/signup/EmailField", () => ({
  EmailField: (props) => {
    captured.email = props;
    return React.createElement("div", { "data-testid": "email-field" });
  },
}));

vi.mock("../../../../src/components/signup/PasswordField", () => ({
  PasswordField: (props) => {
    captured.password = props;
    return React.createElement("div", { "data-testid": "password-field" });
  },
}));

vi.mock("../../../../src/components/signup/TermsCheckbox", () => ({
  TermsCheckbox: (props) => {
    captured.terms = props;
    return React.createElement("div", { "data-testid": "terms-checkbox" });
  },
}));

vi.mock("../../../../src/components/signup/OtpField", () => ({
  OtpField: (props) => {
    captured.otp = props;
    return React.createElement("div", { "data-testid": "otp-field" });
  },
}));

vi.mock("../../../../src/components/signup/SubmitButton", () => ({
  SubmitButton: (props) => {
    captured.submit = props;
    return React.createElement("button", {
      "data-testid": "submit-button",
      onClick: props.onClick,
      disabled: props.loading,
      "data-otp-sent": String(props.otpSent),
    });
  },
}));

vi.mock("../../../../src/components/signup/AuthFooter", () => ({
  AuthFooter: () =>
    React.createElement("div", { "data-testid": "auth-footer" }),
}));

vi.mock("../../../../src/components/signup/OrDivider", () => ({
  OrDivider: (props) => {
    captured.divider = props;
    return React.createElement("div", {
      "data-testid": "or-divider",
      "data-dimmed": String(props.dimmed),
    });
  },
}));

vi.mock("../../../../src/components/signup/GoogleAuthButton", () => ({
  GoogleAuthButton: (props) => {
    captured.google = props;
    return React.createElement("button", {
      "data-testid": "google-button",
      disabled: props.disabled,
      onClick: props.onClick,
    });
  },
}));

import { SignupForm } from "../../../../src/components/signup/SignupForm";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
const baseHandlers = {
  setUserName: vi.fn(),
  setEmail: vi.fn(),
  setPassword: vi.fn(),
  onToggleShowPassword: vi.fn(),
  setAgreed: vi.fn(),
  onOpenPrivacy: vi.fn(),
  onOpenTerms: vi.fn(),
  setOtp: vi.fn(),
  onSubmit: vi.fn(),
  onGoogleAuth: vi.fn(),
};

const makeFormProps = (overrides = {}) => ({
  username: "john",
  checkingUsername: false,
  usernameAvailable: null,
  email: "john@example.com",
  password: "secret",
  showPassword: false,
  agreed: true,
  otpSent: false,
  otp: "",
  loading: false,
  ...baseHandlers,
  ...overrides,
});

const resetCaptured = () => {
  for (const key of Object.keys(captured)) captured[key] = null;
};

// ---------------------------------------------------------------------------
// Suite
// ---------------------------------------------------------------------------
describe("SignupForm", () => {
  beforeEach(resetCaptured);

  describe("before the OTP is sent", () => {
    it("renders all step-1 fields with their controlled values", () => {
      render(<SignupForm {...makeFormProps()} />);

      expect(screen.getByTestId("username-field")).toBeInTheDocument();
      expect(captured.username).toEqual({
        value: "john",
        onChange: baseHandlers.setUserName,
        checkingUsername: false,
        usernameAvailable: null,
      });
      expect(captured.email).toEqual({
        value: "john@example.com",
        onChange: baseHandlers.setEmail,
      });
      expect(captured.password).toEqual({
        value: "secret",
        onChange: baseHandlers.setPassword,
        showPassword: false,
        onToggleShowPassword: baseHandlers.onToggleShowPassword,
      });
      expect(captured.terms).toEqual({
        agreed: true,
        onAgreeChange: baseHandlers.setAgreed,
        onOpenPrivacy: baseHandlers.onOpenPrivacy,
        onOpenTerms: baseHandlers.onOpenTerms,
      });
    });

    it("hides the OTP field and leaves the tree undimmed", () => {
      render(<SignupForm {...makeFormProps()} />);

      expect(screen.queryByTestId("otp-field")).toBeNull();

      const root = document.querySelector("[class*='space-y-5']");
      const firstSection = root.firstElementChild;
      expect(firstSection.className).toContain("opacity-100");
      expect(firstSection.className).not.toContain("pointer-events-none");
      expect(captured.divider).toEqual({ dimmed: false });
    });

    it("wires the submit button and the Google button", () => {
      render(<SignupForm {...makeFormProps()} />);

      expect(captured.submit).toEqual({
        onClick: baseHandlers.onSubmit,
        loading: false,
        otpSent: false,
      });

      const google = screen.getByTestId("google-button");
      expect(google).not.toBeDisabled();
      expect(captured.google).toEqual({
        onClick: baseHandlers.onGoogleAuth,
        disabled: false,
      });

      expect(screen.getByTestId("auth-footer")).toBeInTheDocument();
    });
  });

  describe("after the OTP is sent", () => {
    const otpProps = makeFormProps({
      otpSent: true,
      otp: "123456",
      loading: true,
    });

    it("dimms step 1, reveals the OTP field and dims the divider", () => {
      render(<SignupForm {...otpProps} />);

      const root = document.querySelector("[class*='space-y-5']");
      const firstSection = root.firstElementChild;
      expect(firstSection.className).toContain("opacity-50");
      expect(firstSection.className).toContain("pointer-events-none");
      expect(firstSection.className).toContain("grayscale");

      expect(captured.otp).toEqual({
        value: "123456",
        onChange: baseHandlers.setOtp,
      });

      expect(captured.divider).toEqual({ dimmed: true });
    });

    it("switches the submit button to the verify state and disables Google", () => {
      render(<SignupForm {...otpProps} />);

      const submit = screen.getByTestId("submit-button");
      expect(submit).toHaveAttribute("data-otp-sent", "true");
      expect(captured.submit).toEqual({
        onClick: baseHandlers.onSubmit,
        loading: true,
        otpSent: true,
      });

      const google = screen.getByTestId("google-button");
      expect(google).toBeDisabled();
      expect(captured.google).toEqual({
        onClick: baseHandlers.onGoogleAuth,
        disabled: true,
      });
    });
  });

  it("re-renders with new handlers without dropping forwarded props", () => {
    const onSubmit = vi.fn();
    const onGoogleAuth = vi.fn();
    const { rerender } = render(
      <SignupForm
        {...makeFormProps({ onSubmit, onGoogleAuth })}
      />
    );
    const firstSubmit = captured.submit.onClick;

    const onSubmit2 = vi.fn();
    const onGoogleAuth2 = vi.fn();
    rerender(<SignupForm {...makeFormProps({ onSubmit: onSubmit2, onGoogleAuth: onGoogleAuth2 })} />);

    expect(firstSubmit).toBe(onSubmit);
    expect(captured.submit.onClick).toBe(onSubmit2);
    expect(captured.google.onClick).toBe(onGoogleAuth2);
  });
});
