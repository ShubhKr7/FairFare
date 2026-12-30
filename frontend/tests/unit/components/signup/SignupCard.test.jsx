// @vitest-environment jsdom
// =============================================================================
// tests/unit/components/signup/SignupCard.test.jsx
// -----------------------------------------------------------------------------
// The main card: glow layer, header and the form. The two children are
// mocked to data-testid elements so the test asserts formProps spread the
// whole object through to the form.
// =============================================================================

import { describe, it, expect, vi, beforeEach } from "vitest";
import React from "react";
import { render, screen } from "@testing-library/react";

const captured = {
  header: null,
  form: null,
};

vi.mock("../../../../src/components/signup/SignupHeader", () => ({
  SignupHeader: (props) => {
    captured.header = props;
    return React.createElement("div", { "data-testid": "signup-header" });
  },
}));

vi.mock("../../../../src/components/signup/SignupForm", () => ({
  SignupForm: (props) => {
    captured.form = props;
    return React.createElement("div", { "data-testid": "signup-form" });
  },
}));

import { SignupCard } from "../../../../src/components/signup/SignupCard";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
const makeFormProps = (overrides = {}) => ({
  username: "john",
  setUserName: vi.fn(),
  email: "john@example.com",
  setEmail: vi.fn(),
  password: "secret",
  setPassword: vi.fn(),
  agreed: true,
  setAgreed: vi.fn(),
  otpSent: false,
  onSubmit: vi.fn(),
  loading: false,
  ...overrides,
});

const resetCaptured = () => {
  for (const key of Object.keys(captured)) captured[key] = null;
};

// ---------------------------------------------------------------------------
// Suite
// ---------------------------------------------------------------------------
describe("SignupCard", () => {
  beforeEach(resetCaptured);

  it("renders the header and spreads every form prop through to the form", () => {
    const formProps = makeFormProps();
    render(<SignupCard formProps={formProps} />);

    expect(screen.getByTestId("signup-header")).toBeInTheDocument();
    expect(captured.header).toEqual({});
    // SignupCard renders <SignupForm {...formProps} /> — a fresh object,
    // so compare by value rather than identity.
    expect(captured.form).toEqual(formProps);
    expect(captured.form).not.toBe(formProps);
  });

  it("re-renders with a new formProps object and keeps forwarding", () => {
    const formProps = makeFormProps();
    const { rerender } = render(<SignupCard formProps={formProps} />);
    const first = captured.form;

    const formProps2 = makeFormProps({ otpSent: true });
    rerender(<SignupCard formProps={formProps2} />);

    expect(first).toEqual(formProps);
    expect(captured.form).toEqual(formProps2);
  });
});
