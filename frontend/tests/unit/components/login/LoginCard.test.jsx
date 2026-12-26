// @vitest-environment jsdom
// =============================================================================
// tests/unit/components/login/LoginCard.test.jsx
// -----------------------------------------------------------------------------
// The portal card: header, the form wired through formProps, and the
// "Secured by" footer.
// =============================================================================

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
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
import { LoginCard } from "../../../../src/components/login/LoginCard";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
const makeFormProps = (overrides = {}) => ({
  onSubmit: vi.fn((e) => e.preventDefault()),
  email: "seed@example.com",
  setEmail: vi.fn(),
  password: "seed-secret",
  setPassword: vi.fn(),
  showPassword: false,
  onToggleShowPassword: vi.fn(),
  loading: false,
  onGoogleAuth: vi.fn(),
  ...overrides,
});

// ---------------------------------------------------------------------------
// Suite
// ---------------------------------------------------------------------------
describe("LoginCard", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it("renders the header and the secured-by footer", () => {
    render(<LoginCard formProps={makeFormProps()} />);

    expect(
      screen.getByRole("heading", { name: "Welcome Back" })
    ).toBeInTheDocument();
    expect(
      screen.getByText("Secured by FairFare Identity Services")
    ).toBeInTheDocument();
  });

  it("renders the form with the seeded field values", () => {
    render(<LoginCard formProps={makeFormProps()} />);

    expect(screen.getByPlaceholderText("name@example.com")).toHaveValue(
      "seed@example.com"
    );
    expect(screen.getByPlaceholderText("••••••••")).toHaveValue("seed-secret");
  });

  it("submits the form through the formProps.onSubmit handler", () => {
    const onSubmit = vi.fn((e) => e.preventDefault());
    const { container } = render(
      <LoginCard formProps={makeFormProps({ onSubmit })} />
    );

    fireEvent.submit(container.querySelector("form"));

    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it("triggers the Google auth handler through the form", () => {
    const onGoogleAuth = vi.fn();
    render(<LoginCard formProps={makeFormProps({ onGoogleAuth })} />);

    fireEvent.click(
      screen.getByRole("button", { name: "Continue with Google" })
    );

    expect(onGoogleAuth).toHaveBeenCalledTimes(1);
  });

  it("updates the email field through formProps.setEmail", () => {
    const setEmail = vi.fn();
    render(<LoginCard formProps={makeFormProps({ setEmail })} />);

    const input = screen.getByPlaceholderText("name@example.com");
    fireEvent.change(input, { target: { value: "typed@example.com" } });

    expect(setEmail).toHaveBeenCalledTimes(1);
    expect(setEmail).toHaveBeenCalledWith("typed@example.com");
  });

  it("disables the actions while loading", () => {
    render(<LoginCard formProps={makeFormProps({ loading: true })} />);

    expect(
      screen.getByRole("button", { name: "Authenticating..." })
    ).toBeDisabled();
    expect(
      screen.getByRole("button", { name: "Continue with Google" })
    ).toBeDisabled();
  });
});
