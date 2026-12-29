// @vitest-environment jsdom
// =============================================================================
// tests/unit/components/login/LoginForm.test.jsx
// -----------------------------------------------------------------------------
// The credentials form: wiring of the email/password fields, links,
// submit and Google button, and form submission.
// =============================================================================

import { describe, it, expect, vi, beforeEach } from "vitest";
import React from "react";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";

// ---------------------------------------------------------------------------
// Module mocks — Link without a Router context
// ---------------------------------------------------------------------------
vi.mock("react-router-dom", () => ({
  Link: ({ children, to, ...rest }) =>
    React.createElement("a", { href: to, ...rest }, children),
}));

// FaEye / FaEyeSlash are not covered by the global react-icons/fa mock in
// tests/setup.js, so provide local mocks for this file only.
vi.mock("react-icons/fa", () => ({
  FaEye: (props) =>
    React.createElement("svg", { "data-testid": "fa-eye-icon", ...props }),
  FaEyeSlash: (props) =>
    React.createElement("svg", { "data-testid": "fa-eye-slash-icon", ...props }),
}));

// ---------------------------------------------------------------------------
// Imports (after mocks are declared)
// ---------------------------------------------------------------------------
import { LoginForm } from "../../../../src/components/login/LoginForm";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
const renderForm = (overrides = {}) => {
  const props = {
    onSubmit: vi.fn((e) => e.preventDefault()),
    email: "",
    setEmail: vi.fn(),
    password: "",
    setPassword: vi.fn(),
    showPassword: false,
    onToggleShowPassword: vi.fn(),
    loading: false,
    onGoogleAuth: vi.fn(),
    ...overrides,
  };
  const utils = render(<LoginForm {...props} />);
  return { ...utils, props };
};

// ---------------------------------------------------------------------------
// Suite
// ---------------------------------------------------------------------------
describe("LoginForm", () => {
  afterEach(cleanup);

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("wires the email field to its setter", () => {
    const setEmail = vi.fn();
    renderForm({ email: "seed@example.com", setEmail });

    const input = screen.getByPlaceholderText("name@example.com");
    expect(input).toHaveValue("seed@example.com");

    fireEvent.change(input, { target: { value: "typed@example.com" } });

    expect(setEmail).toHaveBeenCalledTimes(1);
    expect(setEmail).toHaveBeenCalledWith("typed@example.com");
  });

  it("wires the password field to its setter", () => {
    const setPassword = vi.fn();
    renderForm({ password: "seed", setPassword });

    const input = screen.getByPlaceholderText("••••••••");
    expect(input).toHaveValue("seed");

    fireEvent.change(input, { target: { value: "typed" } });

    expect(setPassword).toHaveBeenCalledTimes(1);
    expect(setPassword).toHaveBeenCalledWith("typed");
  });

  it("toggles password visibility through the eye button", () => {
    const onToggleShowPassword = vi.fn();
    renderForm({ onToggleShowPassword });

    fireEvent.click(screen.getByRole("button", { name: "Show password" }));

    expect(onToggleShowPassword).toHaveBeenCalledTimes(1);
  });

  it("submits the form through the onSubmit prop", () => {
    const onSubmit = vi.fn((e) => e.preventDefault());
    const { container } = renderForm({ onSubmit });

    fireEvent.submit(container.querySelector("form"));

    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it("fires the Google auth handler from the Google button", () => {
    const onGoogleAuth = vi.fn();
    renderForm({ onGoogleAuth });

    fireEvent.click(
      screen.getByRole("button", { name: "Continue with Google" })
    );

    expect(onGoogleAuth).toHaveBeenCalledTimes(1);
  });

  it("disables both buttons while loading", () => {
    renderForm({ loading: true });

    expect(
      screen.getByRole("button", { name: "Authenticating..." })
    ).toBeDisabled();
    expect(
      screen.getByRole("button", { name: "Continue with Google" })
    ).toBeDisabled();
  });

  it("renders the auth quick links", () => {
    renderForm();

    expect(screen.getByText("Create account").closest("a")).toHaveAttribute(
      "href",
      "/sign-up"
    );
    expect(
      screen.getByText("Forgot password?").closest("a")
    ).toHaveAttribute("href", "/forgot-password");
  });
});
