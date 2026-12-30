// @vitest-environment jsdom
// =============================================================================
// tests/unit/components/referralSignUp/UserDetailsFields.test.jsx
// -----------------------------------------------------------------------------
// Step 1 form: username (with live availability status), email and password
// fields, plus the greys-out state after the OTP has been sent.
// =============================================================================

import { describe, it, expect, vi } from "vitest";
import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";

// FaEye / FaEyeSlash are not covered by the global react-icons/fa mock in
// tests/setup.js, so provide a local mock for this file only.
vi.mock("react-icons/fa", () => ({
  FaEye: (props) =>
    React.createElement("svg", { "data-testid": "fa-eye-icon", ...props }),
  FaEyeSlash: (props) =>
    React.createElement("svg", {
      "data-testid": "fa-eye-slash-icon",
      ...props,
    }),
}));

import { UserDetailsFields } from "../../../../src/components/referralSignUp/UserDetailsFields";

const baseProps = {
  username: "john",
  onUsernameChange: vi.fn(),
  email: "john@example.com",
  onEmailChange: vi.fn(),
  password: "secret",
  onPasswordChange: vi.fn(),
  showPassword: false,
  onToggleShowPassword: vi.fn(),
  checkingUsername: false,
  usernameAvailable: null,
  prefilledEmail: false,
  disabled: false,
};

const input = (placeholder) => screen.getByPlaceholderText(placeholder);

describe("UserDetailsFields", () => {
  it("renders the username, email and password fields", () => {
    render(<UserDetailsFields {...baseProps} />);

    expect(input("John Doe")).toHaveValue("john");
    expect(input("name@example.com")).toHaveValue("john@example.com");
    expect(input("••••••••")).toHaveValue("secret");
  });

  it("forwards typed values to the change handlers", () => {
    render(<UserDetailsFields {...baseProps} />);

    fireEvent.change(input("John Doe"), { target: { value: "jane" } });
    fireEvent.change(input("name@example.com"), {
      target: { value: "jane@example.com" },
    });
    fireEvent.change(input("••••••••"), { target: { value: "hunter2" } });

    expect(baseProps.onUsernameChange).toHaveBeenCalledTimes(1);
    expect(baseProps.onEmailChange).toHaveBeenCalledTimes(1);
    expect(baseProps.onPasswordChange).toHaveBeenCalledTimes(1);
  });

  it("keeps the password hidden by default and toggles it on demand", () => {
    const { rerender } = render(<UserDetailsFields {...baseProps} />);

    expect(input("••••••••")).toHaveAttribute("type", "password");
    expect(screen.getByTestId("fa-eye-icon")).toBeInTheDocument();
    expect(screen.queryByTestId("fa-eye-slash-icon")).not.toBeInTheDocument();

    fireEvent.click(screen.getByTestId("fa-eye-icon"));
    expect(baseProps.onToggleShowPassword).toHaveBeenCalledTimes(1);

    rerender(<UserDetailsFields {...baseProps} showPassword />);
    expect(input("••••••••")).toHaveAttribute("type", "text");
    expect(screen.getByTestId("fa-eye-slash-icon")).toBeInTheDocument();
  });

  it("shows the checking-in-progress status while a check is in flight", () => {
    render(<UserDetailsFields {...baseProps} checkingUsername />);

    expect(
      screen.getByText("Checking availability...")
    ).toBeInTheDocument();
  });

  it("shows the available confirmation for a positive result", () => {
    render(<UserDetailsFields {...baseProps} usernameAvailable />);

    expect(screen.getByText("✓ Username is available")).toBeInTheDocument();
  });

  it("shows the taken notice for a negative result", () => {
    render(
      <UserDetailsFields {...baseProps} usernameAvailable={false} />
    );

    expect(screen.getByText("✗ Username already taken")).toBeInTheDocument();
  });

  it("hides the availability statuses when none is pending", () => {
    render(<UserDetailsFields {...baseProps} />);

    expect(
      screen.queryByText("Checking availability...")
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText("✓ Username is available")
    ).not.toBeInTheDocument();
    expect(screen.queryByText("✗ Username already taken")).not.toBeInTheDocument();
  });

  it("notes when the email was pre-filled from an invitation link", () => {
    const { rerender } = render(
      <UserDetailsFields {...baseProps} prefilledEmail />
    );

    expect(
      screen.getByText("Pre-filled from invitation link")
    ).toBeInTheDocument();

    rerender(<UserDetailsFields {...baseProps} prefilledEmail={false} />);
    expect(
      screen.queryByText("Pre-filled from invitation link")
    ).not.toBeInTheDocument();
  });

  it("greys out and disables interaction when disabled", () => {
    const { container } = render(
      <UserDetailsFields {...baseProps} disabled />
    );

    expect(container.firstChild).toHaveClass("opacity-50");
    expect(container.firstChild).toHaveClass("pointer-events-none");
    expect(container.firstChild).toHaveClass("grayscale");
  });
});
