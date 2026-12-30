// @vitest-environment jsdom
// =============================================================================
// tests/unit/components/referralSignUp/SignUpCard.test.jsx
// -----------------------------------------------------------------------------
// The card's job is pure wiring: every child is stubbed and the tests assert
// which props get forwarded, which children mount, and which get disabled,
// across the otpSent / loading branch combinations.
// =============================================================================

import { describe, it, expect, vi } from "vitest";
import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";

// vi.mock is hoisted to the top of the file, so the `captured` helper must be
// defined *after* the mocks — otherwise `captured` is accessed before initialization.
const captured = { userDetails: null };

vi.mock("../../../../src/components/referralSignUp/SignUpHeader", () => ({
  SignUpHeader: () => React.createElement("div", { "data-testid": "stub-header" }),
}));

vi.mock("../../../../src/components/referralSignUp/UserDetailsFields", () => ({
  UserDetailsFields: (props) => {
    captured.userDetails = props;
    return React.createElement("div", { "data-testid": "stub-user-details" });
  },
}));

vi.mock("../../../../src/components/referralSignUp/OtpVerification", () => ({
  OtpVerification: (props) =>
    React.createElement("input", {
      "data-testid": "stub-otp-input",
      value: props.otp,
      onChange: props.onOtpChange,
    }),
}));

vi.mock("../../../../src/components/referralSignUp/PrimaryActionButton", () => ({
  PrimaryActionButton: (props) =>
    React.createElement("button", {
      "data-testid": "stub-primary",
      onClick: props.onClick,
      disabled: props.loading,
    }),
}));

vi.mock("../../../../src/components/referralSignUp/TermsCheckbox", () => ({
  TermsCheckbox: (props) =>
    React.createElement("input", {
      "data-testid": "stub-terms",
      type: "checkbox",
      checked: props.agreed,
      disabled: props.disabled,
      onChange: props.onTermsToggle,
    }),
}));

vi.mock("../../../../src/components/referralSignUp/AuthFooter", () => ({
  AuthFooter: () => React.createElement("div", { "data-testid": "stub-footer" }),
}));

vi.mock("../../../../src/components/referralSignUp/OrDivider", () => ({
  OrDivider: (props) =>
    React.createElement("div", {
      "data-testid": "stub-or",
      "data-dimmed": String(!!props.dimmed),
    }),
}));

vi.mock("../../../../src/components/referralSignUp/GoogleAuthButton", () => ({
  GoogleAuthButton: (props) =>
    React.createElement("button", {
      "data-testid": "stub-google",
      onClick: props.onClick,
      disabled: props.disabled,
    }),
}));

import { SignUpCard } from "../../../../src/components/referralSignUp/SignUpCard";

const makeFormProps = (overrides = {}) => ({
  username: "stacy",
  onUsernameChange: vi.fn(),
  email: "stacy@example.com",
  onEmailChange: vi.fn(),
  password: "secret",
  onPasswordChange: vi.fn(),
  showPassword: false,
  onToggleShowPassword: vi.fn(),
  checkingUsername: false,
  usernameAvailable: null,
  prefilledEmail: false,
  otp: "424242",
  onOtpChange: vi.fn(),
  otpSent: false,
  onPrimaryAction: vi.fn(),
  loading: false,
  agreed: false,
  onTermsToggle: vi.fn(),
  onGoogleAuth: vi.fn(),
  ...overrides,
});

describe("SignUpCard", () => {
  it("mounts the whole tree in step 1 (otp not sent)", () => {
    render(<SignUpCard formProps={makeFormProps()} />);

    expect(screen.getByTestId("stub-header")).toBeInTheDocument();
    expect(screen.getByTestId("stub-footer")).toBeInTheDocument();
    expect(screen.getByTestId("stub-or")).toHaveAttribute("data-dimmed", "false");
    // Step 2 only appears after the code has been sent.
    expect(screen.queryByTestId("stub-otp-input")).not.toBeInTheDocument();
  });

  it("forwards the step 1 field props to UserDetailsFields", () => {
    const formProps = makeFormProps();
    render(<SignUpCard formProps={formProps} />);

    const capturedProps = captured.userDetails;
    expect(capturedProps.username).toBe("stacy");
    expect(capturedProps.onUsernameChange).toBe(formProps.onUsernameChange);
    expect(capturedProps.email).toBe("stacy@example.com");
    expect(capturedProps.onEmailChange).toBe(formProps.onEmailChange);
    expect(capturedProps.password).toBe("secret");
    expect(capturedProps.onPasswordChange).toBe(formProps.onPasswordChange);
    expect(capturedProps.showPassword).toBe(false);
    expect(capturedProps.onToggleShowPassword).toBe(formProps.onToggleShowPassword);
    expect(capturedProps.checkingUsername).toBe(false);
    expect(capturedProps.usernameAvailable).toBe(null);
    expect(capturedProps.prefilledEmail).toBe(false);
    // Greys out only once the OTP has been sent.
    expect(capturedProps.disabled).toBe(false);
  });

  it("slides in OtpVerification with its props once otpSent", () => {
    const onOtpChange = vi.fn();
    render(<SignUpCard formProps={makeFormProps({ otpSent: true, onOtpChange })} />);

    const input = screen.getByTestId("stub-otp-input");
    expect(input).toHaveValue("424242");
    fireEvent.change(input, { target: { value: "1" } });
    expect(onOtpChange).toHaveBeenCalledTimes(1);
  });

  it("keeps step 1 and the terms disabled while otpSent", () => {
    render(<SignUpCard formProps={makeFormProps({ otpSent: true })} />);

    expect(captured.userDetails.disabled).toBe(true);
    expect(screen.getByTestId("stub-terms")).toBeDisabled();
    expect(screen.getByTestId("stub-or")).toHaveAttribute("data-dimmed", "true");
  });

  it("disables the Google button when loading or otpSent", () => {
    // Test 1: initial state (no loading, no otpSent)
    const { unmount, rerender } = render(<SignUpCard formProps={makeFormProps()} />);
    const googleBtns1 = screen.getAllByTestId("stub-google");
    expect(googleBtns1.length).toBe(1);
    expect(googleBtns1[0]).not.toBeDisabled();
    unmount();

    // Test 2: with loading: true
    const { unmount: unmount2 } = render(<SignUpCard formProps={makeFormProps({ loading: true })} />);
    const googleBtns2 = screen.getAllByTestId("stub-google");
    expect(googleBtns2.length).toBe(1);
    expect(googleBtns2[0]).toBeDisabled();
    unmount2();

    // Test 3: with otpSent: true
    const { unmount: unmount3 } = render(<SignUpCard formProps={makeFormProps({ otpSent: true })} />);
    const googleBtns3 = screen.getAllByTestId("stub-google");
    expect(googleBtns3.length).toBe(1);
    expect(googleBtns3[0]).toBeDisabled();
    unmount3();
  });

  it("wires the primary action click through to onPrimaryAction", () => {
    const onPrimaryAction = vi.fn();
    const { rerender } = render(
      <SignUpCard formProps={makeFormProps({ onPrimaryAction })} />
    );

    const primary = screen.getByTestId("stub-primary");
    expect(primary).not.toBeDisabled();
    fireEvent.click(primary);
    expect(onPrimaryAction).toHaveBeenCalledTimes(1);

    const secondAction = vi.fn();
    rerender(
      <SignUpCard
        formProps={makeFormProps({ onPrimaryAction: secondAction, otpSent: true })}
      />
    );
    fireEvent.click(screen.getByTestId("stub-primary"));
    expect(secondAction).toHaveBeenCalledTimes(1);
  });

  it("disables the primary action while loading", () => {
    render(<SignUpCard formProps={makeFormProps({ loading: true })} />);

    expect(screen.getByTestId("stub-primary")).toBeDisabled();
  });

  it("forwards the terms and Google handlers", () => {
    const onTermsToggle = vi.fn();
    const onGoogleAuth = vi.fn();
    render(
      <SignUpCard
        formProps={makeFormProps({ onTermsToggle, onGoogleAuth, agreed: true })}
      />
    );

    fireEvent.click(screen.getByTestId("stub-terms"));
    expect(onTermsToggle).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId("stub-terms")).toBeChecked();

    fireEvent.click(screen.getByTestId("stub-google"));
    expect(onGoogleAuth).toHaveBeenCalledTimes(1);
  });
});
