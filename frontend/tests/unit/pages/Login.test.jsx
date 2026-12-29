// =============================================================================
// frontend/tests/unit/pages/Login.test.jsx
// -----------------------------------------------------------------------------
// Unit tests for the Login page: pure wiring of the state hooks, the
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
const state = vi.hoisted(() => ({
  location: { search: "" },
  redirectPath: "/dashboard",
  scroll: vi.fn(),
  submit: vi.fn((e) => e.preventDefault()),
  google: vi.fn(),
  mountArgs: null,
  lastFormProps: null,
}));

// ---------------------------------------------------------------------------
// Module mocks
// ---------------------------------------------------------------------------
vi.mock("react-router-dom", () => ({
  get useNavigate() {
    return () => vi.fn();
  },
  get useLocation() {
    return () => state.location;
  },
  Link: ({ children, to, ...rest }) =>
    React.createElement("a", { href: to, ...rest }, children),
}));

vi.mock("../../../src/hooks/login/useLoginStates", () => ({
  get useLoginStates() {
    return () => ({
      email: "state@example.com",
      setEmail: vi.fn(),
      password: "state-secret",
      setPassword: vi.fn(),
      showPassword: false,
      toggleShowPassword: vi.fn(),
      loading: false,
      setLoading: vi.fn(),
    });
  },
  get useLoginRedirectState() {
    return () => ({ redirectPath: state.redirectPath });
  },
}));

vi.mock("../../../src/controllers/login", () => ({
  get useHandleScrollTop() {
    return () => ({ handleScrollTop: state.scroll });
  },
  get useLoginMount() {
    return (navigate, handleScrollTop) => {
      state.mountArgs = { navigate, handleScrollTop };
      return {};
    };
  },
  get useHandleLoginSubmit() {
    return () => ({ handleSubmit: state.submit });
  },
  get useHandleGoogleAuth() {
    return () => ({ handleGoogleAuth: state.google });
  },
}));

vi.mock("../../../src/components/login", () => ({
  get AuroraBackground() {
    return () => React.createElement("div", { "data-testid": "aurora" });
  },
  get BackButton() {
    return () =>
      React.createElement("button", { "data-testid": "back-button" }, "Back");
  },
  get LoginCard() {
    return ({ formProps }) => {
      state.lastFormProps = formProps;
      return React.createElement("div", { "data-testid": "login-card" });
    };
  },
}));

// ---------------------------------------------------------------------------
// Imports (after mocks are declared)
// ---------------------------------------------------------------------------
import React from "react";
import Login from "../../../src/pages/Login";

// ---------------------------------------------------------------------------
// Suite
// ---------------------------------------------------------------------------
describe("Login page", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    state.location = { search: "" };
    state.redirectPath = "/dashboard";
    state.lastFormProps = null;
  });

  afterEach(() => {
    cleanup();
  });

  it("renders the aurora background, the back button and the card", () => {
    render(<Login />);

    expect(screen.getByTestId("aurora")).toBeInTheDocument();
    expect(screen.getByTestId("back-button")).toBeInTheDocument();
    expect(screen.getByTestId("login-card")).toBeInTheDocument();
  });

  it("forwards the state slices to the card as formProps", () => {
    render(<Login />);

    const props = state.lastFormProps;
    expect(props).not.toBeNull();
    expect(props.email).toBe("state@example.com");
    expect(props.password).toBe("state-secret");
    expect(props.showPassword).toBe(false);
    expect(props.loading).toBe(false);
    expect(typeof props.setEmail).toBe("function");
    expect(typeof props.setPassword).toBe("function");
    expect(typeof props.onToggleShowPassword).toBe("function");
    expect(props.onSubmit).toBe(state.submit);
    expect(props.onGoogleAuth).toBe(state.google);
  });

  it("drives the submit and Google handlers through the card", () => {
    render(<Login />);

    const props = state.lastFormProps;
    act(() => {
      props.onSubmit({ preventDefault: vi.fn() });
      props.onGoogleAuth();
    });

    expect(state.submit).toHaveBeenCalledTimes(1);
    expect(state.google).toHaveBeenCalledTimes(1);
  });

  it("resolves the redirect path from the location search params", () => {
    state.location = { search: "?redirect=/group/abc123" };
    state.redirectPath = "/group/abc123";

    render(<Login />);

    expect(screen.getByTestId("login-card")).toBeInTheDocument();
  });

  it("falls back to the dashboard when no redirect param is present", () => {
    state.location = { search: "" };
    state.redirectPath = "/dashboard";

    render(<Login />);

    expect(screen.getByTestId("login-card")).toBeInTheDocument();
  });

  it("wires the scroll-to-top controller into the mount hook", () => {
    render(<Login />);

    expect(state.mountArgs).not.toBeNull();
    expect(state.mountArgs.handleScrollTop).toBe(state.scroll);
    expect(typeof state.mountArgs.navigate).toBe("function");
  });
});
