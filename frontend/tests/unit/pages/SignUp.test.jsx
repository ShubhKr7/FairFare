// =============================================================================
// frontend/tests/unit/pages/SignUp.test.jsx
// -----------------------------------------------------------------------------
// Unit tests for the SignUp page: pure wiring of the state hooks, the
// controller hooks and the presentational components.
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
// Hoisted mutable state — lets each test configure the mocked hooks
// ---------------------------------------------------------------------------
const makeStates = (overrides = {}) => ({
  username: "shubhankar",
  setUserName: vi.fn(),
  email: "shubhankar@example.com",
  setEmail: vi.fn(),
  password: "state-secret",
  setPassword: vi.fn(),
  showPassword: false,
  toggleShowPassword: vi.fn(),
  otp: "",
  setOtp: vi.fn(),
  otpSent: false,
  setOtpSent: vi.fn(),
  otpGenerated: "generated-otp",
  setOtpGenerated: vi.fn(),
  loading: false,
  setLoading: vi.fn(),
  agreed: false,
  setAgreed: vi.fn(),
  activeModal: null,
  setActiveModal: vi.fn(),
  isSummarizing: false,
  setIsSummarizing: vi.fn(),
  showSummary: false,
  setShowSummary: vi.fn(),
  thinkingText: "",
  setThinkingText: vi.fn(),
  summaryTemplateIndex: 0,
  setSummaryTemplateIndex: vi.fn(),
  termsContent: null,
  setTermsContent: vi.fn(),
  privacyContent: null,
  setPrivacyContent: vi.fn(),
  loadingDocs: false,
  setLoadingDocs: vi.fn(),
  usernameAvailable: null,
  setUsernameAvailable: vi.fn(),
  checkingUsername: false,
  setCheckingUsername: vi.fn(),
  ...overrides,
});

const state = vi.hoisted(() => ({
  states: {},
  navigateMock: vi.fn(),
  scroll: vi.fn(),
  summarize: vi.fn(),
  otpSend: vi.fn(),
  otpVerify: vi.fn(),
  google: vi.fn(),
  mountArgs: null,
  usernameArgs: null,
  modalArgs: null,
  summarizeArgs: null,
  otpSendArgs: null,
  otpVerifyArgs: null,
  googleArgs: null,
  lastFormProps: null,
  lastModalProps: null,
}));

// ---------------------------------------------------------------------------
// Module mocks
// ---------------------------------------------------------------------------
vi.mock("react-router-dom", () => ({
  get useNavigate() {
    return () => state.navigateMock;
  },
  Link: ({ children, to, ...rest }) =>
    React.createElement("a", { href: to, ...rest }, children),
}));

vi.mock("../../../src/hooks/signup/useSignupStates", () => ({
  get useSignupStates() {
    return () => state.states;
  },
}));

vi.mock("../../../src/controllers/signup", () => ({
  get useHandleScrollTop() {
    return () => ({ handleScrollTop: state.scroll });
  },
  get useSignupMount() {
    return (...args) => {
      state.mountArgs = args;
      return {};
    };
  },
  get useUsernameCheck() {
    return (...args) => {
      state.usernameArgs = args;
      return {};
    };
  },
  get useModalEffects() {
    return (...args) => {
      state.modalArgs = args;
      return {};
    };
  },
  get useHandleSummarize() {
    return (...args) => {
      state.summarizeArgs = args;
      return { handleSummarize: state.summarize };
    };
  },
  get useHandleOtpSend() {
    return (...args) => {
      state.otpSendArgs = args;
      return { handleOtpSend: state.otpSend };
    };
  },
  get useHandleOtpVerify() {
    return (...args) => {
      state.otpVerifyArgs = args;
      return { handleOtpVerify: state.otpVerify };
    };
  },
  get useHandleGoogleAuth() {
    return (...args) => {
      state.googleArgs = args;
      return { handleGoogleAuth: state.google };
    };
  },
}));

vi.mock("react-helmet", () => ({
  get Helmet() {
    return ({ children }) =>
      React.createElement("div", { "data-testid": "helmet" }, children);
  },
}));

vi.mock("../../../src/components/signup", () => ({
  get AuroraBackground() {
    return () => React.createElement("div", { "data-testid": "aurora" });
  },
  get BackButton() {
    return () =>
      React.createElement("button", { "data-testid": "back-button" }, "Back");
  },
  get SignupCard() {
    return ({ formProps }) => {
      state.lastFormProps = formProps;
      return React.createElement("div", { "data-testid": "signup-card" });
    };
  },
  get LegalModal() {
    return (props) => {
      state.lastModalProps = props;
      return React.createElement("div", { "data-testid": "legal-modal" });
    };
  },
}));

// ---------------------------------------------------------------------------
// Imports (after mocks are declared)
// ---------------------------------------------------------------------------
import React from "react";
import SignUp from "../../../src/pages/SignUp";

// ---------------------------------------------------------------------------
// Suite
// ---------------------------------------------------------------------------
describe("SignUp page", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    state.states = makeStates();
    state.lastFormProps = null;
    state.lastModalProps = null;
    state.mountArgs = null;
    state.usernameArgs = null;
    state.modalArgs = null;
    state.summarizeArgs = null;
    state.otpSendArgs = null;
    state.otpVerifyArgs = null;
    state.googleArgs = null;
    document.title = "";
  });

  afterEach(() => {
    cleanup();
  });

  it("renders the aurora background, the back button and the card", () => {
    render(<SignUp />);

    expect(screen.getByTestId("aurora")).toBeInTheDocument();
    expect(screen.getByTestId("back-button")).toBeInTheDocument();
    expect(screen.getByTestId("signup-card")).toBeInTheDocument();
    expect(screen.queryByTestId("legal-modal")).toBeNull();
  });

  it("sets the helmet title, description and canonical link", () => {
    render(<SignUp />);

    const helmet = screen.getByTestId("helmet");
    expect(
      helmet.querySelector("title")?.textContent
    ).toBe("FairFare | Sign Up");
    expect(
      helmet.querySelector('meta[name="description"]')?.getAttribute("content")
    ).toBe(
      "Create a FairFare account to split bills and track shared expenses with friends"
    );
    expect(
      helmet.querySelector('link[rel="canonical"]')?.getAttribute("href")
    ).toBe("https://fairfare-beta.vercel.app/sign-up");
  });

  it("forwards the state slices to the card as formProps", () => {
    render(<SignUp />);

    const props = state.lastFormProps;
    expect(props).not.toBeNull();
    expect(props.username).toBe("shubhankar");
    expect(props.email).toBe("shubhankar@example.com");
    expect(props.password).toBe("state-secret");
    expect(props.showPassword).toBe(false);
    expect(props.otpSent).toBe(false);
    expect(props.otp).toBe("");
    expect(props.loading).toBe(false);
    expect(props.agreed).toBe(false);
    expect(props.usernameAvailable).toBe(null);
    expect(props.checkingUsername).toBe(false);
    expect(props.setUserName).toBe(state.states.setUserName);
    expect(props.setEmail).toBe(state.states.setEmail);
    expect(props.setPassword).toBe(state.states.setPassword);
    expect(props.onToggleShowPassword).toBe(state.states.toggleShowPassword);
    expect(props.setAgreed).toBe(state.states.setAgreed);
    expect(props.setOtp).toBe(state.states.setOtp);
    expect(props.onGoogleAuth).toBe(state.google);
  });

  it("sends the OTP from submit while the otp is not yet sent", () => {
    render(<SignUp />);

    act(() => {
      state.lastFormProps.onSubmit({ preventDefault: vi.fn() });
    });

    expect(state.otpSend).toHaveBeenCalledTimes(1);
    expect(state.otpVerify).not.toHaveBeenCalled();
  });

  it("verifies the OTP from submit once the otp has been sent", () => {
    state.states = makeStates({ otpSent: true, otp: "123456" });
    render(<SignUp />);

    act(() => {
      state.lastFormProps.onSubmit({ preventDefault: vi.fn() });
    });

    expect(state.otpVerify).toHaveBeenCalledTimes(1);
    expect(state.otpSend).not.toHaveBeenCalled();
  });

  it("opens and closes the legal modal through the card helpers", () => {
    render(<SignUp />);

    act(() => {
      state.lastFormProps.onOpenPrivacy();
    });
    expect(state.states.setActiveModal).toHaveBeenLastCalledWith("privacy");

    act(() => {
      state.lastFormProps.onOpenTerms();
    });
    expect(state.states.setActiveModal).toHaveBeenLastCalledWith("terms");
  });

  it("hides the modal while no active modal is set and shows it when one is", () => {
    state.states = makeStates({ activeModal: "terms", termsContent: "terms-doc" });
    render(<SignUp />);

    expect(screen.getByTestId("legal-modal")).toBeInTheDocument();

    const modal = state.lastModalProps;
    expect(modal.activeModal).toBe("terms");
    expect(modal.termsContent).toBe("terms-doc");
    expect(modal.onSummarize).toBe(state.summarize);

    act(() => {
      modal.onClose();
    });
    expect(state.states.setActiveModal).toHaveBeenCalledWith(null);

    act(() => {
      modal.onExitSummary();
    });
    expect(state.states.setShowSummary).toHaveBeenCalledWith(false);
  });

  it("wires every controller hook with the page's state slices", () => {
    render(<SignUp />);

    const s = state.states;
    expect(state.mountArgs).toEqual([
      state.scroll,
      s.setTermsContent,
      s.setPrivacyContent,
      s.setLoadingDocs,
    ]);
    expect(state.usernameArgs).toEqual([
      "shubhankar",
      s.setUsernameAvailable,
      s.setCheckingUsername,
    ]);
    expect(state.modalArgs).toEqual([
      s.activeModal,
      s.isSummarizing,
      s.setIsSummarizing,
      s.setShowSummary,
      s.setThinkingText,
    ]);
    expect(state.summarizeArgs).toEqual([
      s.setIsSummarizing,
      s.setShowSummary,
      s.setSummaryTemplateIndex,
    ]);
    expect(state.otpSendArgs).toEqual([
      "shubhankar@example.com",
      "shubhankar",
      "state-secret",
      false,
      null,
      false,
      s.setLoading,
      s.setOtpSent,
      s.setOtpGenerated,
    ]);
    expect(state.otpVerifyArgs.slice(0, 5)).toEqual([
      "shubhankar@example.com",
      "",
      "generated-otp",
      "state-secret",
      "shubhankar",
    ]);
    expect(state.otpVerifyArgs[5]).toBe(state.navigateMock);
    expect(state.googleArgs[0]).toBe(state.navigateMock);
    expect(state.googleArgs[1]).toBe(s.setLoading);
  });
});
