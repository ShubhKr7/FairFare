// =============================================================================
// frontend/tests/unit/pages/ReferralSignUp.test.jsx
// -----------------------------------------------------------------------------
// Unit tests for the ReferralSignUp page: pure wiring of the state hooks,
// the controller hooks and the presentational components.
// =============================================================================

// @vitest-environment jsdom

import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
  afterEach,
} from "vitest";
import { render, screen, cleanup, act } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";

// ---------------------------------------------------------------------------
// Hoisted mutable state — lets each test configure the mocked router and
// hooks.
// ---------------------------------------------------------------------------
const state = vi.hoisted(() => ({
  navigate: vi.fn(),
  referId: "ref_123",
  searchParams: new URLSearchParams(),
  states: null,
  scroll: vi.fn(),
  handlers: {},
  mountArgs: null,
  checkArgs: null,
  otpChangeSetter: null,
  otpSendArgs: null,
  otpVerifyArgs: null,
  googleArgs: null,
  lastFormProps: null,
}));

const makeStates = vi.hoisted(() => () => ({
  username: "stacy",
  setUserName: vi.fn(),
  email: "invite@example.com",
  setEmail: vi.fn(),
  password: "secret",
  setPassword: vi.fn(),
  showPassword: false,
  toggleShowPassword: vi.fn(),
  agreed: true,
  setAgreed: vi.fn(),
  otp: "424242",
  setOtp: vi.fn(),
  otpSent: false,
  setOtpSent: vi.fn(),
  otpGenerated: "111222",
  setOtpGenerated: vi.fn(),
  loading: false,
  setLoading: vi.fn(),
  usernameAvailable: null,
  setUsernameAvailable: vi.fn(),
  checkingUsername: false,
  setCheckingUsername: vi.fn(),
}));

// ---------------------------------------------------------------------------
// Module mocks
// ---------------------------------------------------------------------------
vi.mock("react-router-dom", () => ({
  get useNavigate() {
    return () => state.navigate;
  },
  get useParams() {
    return () => ({ referId: state.referId });
  },
  get useSearchParams() {
    return () => [state.searchParams];
  },
  Link: ({ children, to, ...rest }) =>
    React.createElement("a", { href: to, ...rest }, children),
}));

vi.mock("../../../src/hooks/referralSignUp/useReferralSignUpStates", () => ({
  get useReferralSignUpStates() {
    return () => state.states;
  },
}));

vi.mock("../../../src/controllers/referralSignUp", () => ({
  get useHandleScrollTop() {
    return () => ({ handleScrollTop: state.scroll });
  },
  get useReferralMount() {
    return (handleScrollTop, params, setEmail) => {
      state.mountArgs = { handleScrollTop, params, setEmail };
      return {};
    };
  },
  get useCheckUsername() {
    return (username, setUsernameAvailable, setCheckingUsername) => {
      state.checkArgs = { username, setUsernameAvailable, setCheckingUsername };
      return {};
    };
  },
  get useHandleOtpChange() {
    return (setOtp) => {
      state.otpChangeSetter = setOtp;
      return { handleOtpChange: state.handlers.otpChange };
    };
  },
  get useHandleOtpSend() {
    return (args) => {
      state.otpSendArgs = args;
      return { handleOtpSend: state.handlers.otpSend };
    };
  },
  get useHandleOtpVerify() {
    return (args) => {
      state.otpVerifyArgs = args;
      return { handleOtpVerify: state.handlers.otpVerify };
    };
  },
  get useHandleGoogleAuth() {
    return (referId, navigate, setLoading, agreed) => {
      state.googleArgs = { referId, navigate, setLoading, agreed };
      return { handleGoogleAuth: state.handlers.google };
    };
  },
}));

vi.mock("../../../src/components/referralSignUp", () => ({
  get AuroraBackground() {
    return () => React.createElement("div", { "data-testid": "aurora" });
  },
  get BackButton() {
    return () =>
      React.createElement("button", { "data-testid": "back-button" }, "Home");
  },
  get SignUpCard() {
    return ({ formProps }) => {
      state.lastFormProps = formProps;
      return React.createElement("div", { "data-testid": "sign-up-card" });
    };
  },
}));

// ---------------------------------------------------------------------------
// Imports (after mocks are declared)
// ---------------------------------------------------------------------------
import React from "react";
import ReferralSignUp from "../../../src/pages/referralSignUp";

// ---------------------------------------------------------------------------
// Suite
// ---------------------------------------------------------------------------
describe("ReferralSignUp page", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    state.navigate = vi.fn();
    state.referId = "ref_123";
    state.searchParams = new URLSearchParams();
    state.states = makeStates();
    state.scroll = vi.fn();
    state.handlers = {
      otpChange: vi.fn(),
      otpSend: vi.fn(),
      otpVerify: vi.fn(),
      google: vi.fn(),
    };
    state.mountArgs = null;
    state.checkArgs = null;
    state.otpChangeSetter = null;
    state.otpSendArgs = null;
    state.otpVerifyArgs = null;
    state.googleArgs = null;
    state.lastFormProps = null;
  });

  afterEach(() => {
    cleanup();
  });

  it("renders the aurora background, the back button and the card", () => {
    render(<ReferralSignUp />);

    expect(screen.getByTestId("aurora")).toBeInTheDocument();
    expect(screen.getByTestId("back-button")).toBeInTheDocument();
    expect(screen.getByTestId("sign-up-card")).toBeInTheDocument();
  });

  it("forwards every state slice to the card as formProps", () => {
    render(<ReferralSignUp />);

    const props = state.lastFormProps;
    const s = state.states;
    expect(props.username).toBe("stacy");
    expect(props.email).toBe("invite@example.com");
    expect(props.password).toBe("secret");
    expect(props.showPassword).toBe(false);
    expect(props.checkingUsername).toBe(false);
    expect(props.usernameAvailable).toBe(null);
    expect(props.otp).toBe("424242");
    expect(props.otpSent).toBe(false);
    expect(props.loading).toBe(false);
    expect(props.agreed).toBe(true);
    expect(props.onOtpChange).toBe(state.handlers.otpChange);
    expect(props.onTermsToggle).toBe(s.setAgreed);
    expect(props.onToggleShowPassword).toBe(s.toggleShowPassword);
    expect(props.onGoogleAuth).toBe(state.handlers.google);
  });

  it("drives the field change handlers through the setters", () => {
    render(<ReferralSignUp />);

    const props = state.lastFormProps;
    act(() => {
      props.onUsernameChange({ target: { value: "new-user" } });
      props.onEmailChange({ target: { value: "new@example.com" } });
      props.onPasswordChange({ target: { value: "new-secret" } });
    });

    expect(state.states.setUserName).toHaveBeenCalledWith("new-user");
    expect(state.states.setEmail).toHaveBeenCalledWith("new@example.com");
    expect(state.states.setPassword).toHaveBeenCalledWith("new-secret");
  });

  it("uses handleOtpSend as the primary action before the OTP is sent", () => {
    render(<ReferralSignUp />);

    const props = state.lastFormProps;
    expect(props.onPrimaryAction).toBe(state.handlers.otpSend);

    act(() => {
      props.onPrimaryAction();
    });
    expect(state.handlers.otpSend).toHaveBeenCalledTimes(1);
  });

  it("switches the primary action to handleOtpVerify once otpSent", () => {
    state.states = { ...makeStates(), otpSent: true };
    render(<ReferralSignUp />);

    const props = state.lastFormProps;
    expect(props.otpSent).toBe(true);
    expect(props.onPrimaryAction).toBe(state.handlers.otpVerify);

    act(() => {
      props.onPrimaryAction();
    });
    expect(state.handlers.otpVerify).toHaveBeenCalledTimes(1);
    expect(state.handlers.otpSend).not.toHaveBeenCalled();
  });

  it("marks prefilledEmail only when ?email= matches the current value", () => {
    // Matching param → true.
    state.searchParams = new URLSearchParams({ email: "invite@example.com" });
    render(<ReferralSignUp />);
    expect(state.lastFormProps.prefilledEmail).toBe(true);
    cleanup();

    // Present but different → false.
    state.searchParams = new URLSearchParams({ email: "other@example.com" });
    render(<ReferralSignUp />);
    expect(state.lastFormProps.prefilledEmail).toBe(false);
    cleanup();

    // No param at all → false.
    state.searchParams = new URLSearchParams();
    render(<ReferralSignUp />);
    expect(state.lastFormProps.prefilledEmail).toBe(false);
  });

  it("wires the mount and username-check controllers", () => {
    render(<ReferralSignUp />);

    const s = state.states;
    expect(state.mountArgs).not.toBeNull();
    expect(state.mountArgs.handleScrollTop).toBe(state.scroll);
    expect(state.mountArgs.params).toBe(state.searchParams);
    expect(state.mountArgs.setEmail).toBe(s.setEmail);

    expect(state.checkArgs).toEqual({
      username: "stacy",
      setUsernameAvailable: s.setUsernameAvailable,
      setCheckingUsername: s.setCheckingUsername,
    });

    expect(state.otpChangeSetter).toBe(s.setOtp);
  });

  it("passes the full argument objects to the OTP controllers", () => {
    render(<ReferralSignUp />);

    const s = state.states;
    expect(state.otpSendArgs).toEqual({
      email: "invite@example.com",
      username: "stacy",
      password: "secret",
      usernameAvailable: null,
      checkingUsername: false,
      agreed: true,
      setLoading: s.setLoading,
      setOtpSent: s.setOtpSent,
      setOtpGenerated: s.setOtpGenerated,
    });

    expect(state.otpVerifyArgs).toEqual({
      email: "invite@example.com",
      otp: "424242",
      otpGenerated: "111222",
      password: "secret",
      username: "stacy",
      referId: "ref_123",
      navigate: state.navigate,
    });
  });

  it("passes referId, navigate, loading and consent to the Google controller", () => {
    render(<ReferralSignUp />);

    const s = state.states;
    expect(state.googleArgs).toEqual({
      referId: "ref_123",
      navigate: state.navigate,
      setLoading: s.setLoading,
      agreed: true,
    });

    act(() => {
      state.lastFormProps.onGoogleAuth();
    });
    expect(state.handlers.google).toHaveBeenCalledTimes(1);
  });
});
