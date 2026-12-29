// @vitest-environment jsdom
// =============================================================================
// tests/unit/hooks/login/useLoginStates.test.js
// -----------------------------------------------------------------------------
// Unit tests for the login state hooks: form fields, loading flag,
// redirect-param resolution and the combined useLoginStates hook.
// =============================================================================

import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
  afterEach,
} from "vitest";
import { act, renderHook } from "@testing-library/react";
import {
  useLoginFormState,
  useLoginLoadingState,
  useLoginRedirectState,
  useLoginStates,
} from "../../../../src/hooks/login/useLoginStates";

// ---------------------------------------------------------------------------
// useLoginFormState
// ---------------------------------------------------------------------------
describe("useLoginFormState", () => {
  it("initialises empty fields with the password hidden", () => {
    const { result } = renderHook(() => useLoginFormState());

    expect(result.current).toMatchObject({
      email: "",
      password: "",
      showPassword: false,
    });
  });

  it("updates email and password through their setters", () => {
    const { result } = renderHook(() => useLoginFormState());

    act(() => {
      result.current.setEmail("user@example.com");
    });
    act(() => {
      result.current.setPassword("secret");
    });

    expect(result.current.email).toBe("user@example.com");
    expect(result.current.password).toBe("secret");
  });

  it("toggles the password visibility flag in both directions", () => {
    const { result } = renderHook(() => useLoginFormState());

    act(() => {
      result.current.toggleShowPassword();
    });
    expect(result.current.showPassword).toBe(true);

    act(() => {
      result.current.toggleShowPassword();
    });
    expect(result.current.showPassword).toBe(false);
  });

  it("keeps the toggle handler stable across renders", () => {
    const { result, rerender } = renderHook(() => useLoginFormState());
    const stable = result.current.toggleShowPassword;

    rerender();

    expect(result.current.toggleShowPassword).toBe(stable);
  });
});

// ---------------------------------------------------------------------------
// useLoginLoadingState
// ---------------------------------------------------------------------------
describe("useLoginLoadingState", () => {
  it("starts idle and flips through its setter", () => {
    const { result } = renderHook(() => useLoginLoadingState());

    expect(result.current.loading).toBe(false);

    act(() => {
      result.current.setLoading(true);
    });
    expect(result.current.loading).toBe(true);

    act(() => {
      result.current.setLoading(false);
    });
    expect(result.current.loading).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// useLoginRedirectState
// ---------------------------------------------------------------------------
describe("useLoginRedirectState", () => {
  it("defaults to the dashboard when no redirect param is present", () => {
    const location = { search: "" };
    const { result } = renderHook(() => useLoginRedirectState(location));

    expect(result.current.redirectPath).toBe("/dashboard");
  });

  it("resolves the ?redirect= parameter when one is provided", () => {
    const location = { search: "?redirect=/group/abc123" };
    const { result } = renderHook(() => useLoginRedirectState(location));

    expect(result.current.redirectPath).toBe("/group/abc123");
  });

  it("prefers the redirect param over the dashboard default", () => {
    const location = { search: "?foo=1&redirect=/profile" };
    const { result } = renderHook(() => useLoginRedirectState(location));

    expect(result.current.redirectPath).toBe("/profile");
  });
});

// ---------------------------------------------------------------------------
// useLoginStates (combined)
// ---------------------------------------------------------------------------
describe("useLoginStates", () => {
  it("exposes the form and loading slices in one object", () => {
    const { result } = renderHook(() => useLoginStates());

    expect(result.current).toMatchObject({
      email: "",
      password: "",
      showPassword: false,
      loading: false,
    });
    expect(typeof result.current.setEmail).toBe("function");
    expect(typeof result.current.setPassword).toBe("function");
    expect(typeof result.current.toggleShowPassword).toBe("function");
    expect(typeof result.current.setLoading).toBe("function");
  });

  it("drives every slice through the combined setters", () => {
    const { result } = renderHook(() => useLoginStates());

    act(() => {
      result.current.setEmail("user@example.com");
      result.current.setPassword("secret");
      result.current.toggleShowPassword();
      result.current.setLoading(true);
    });

    expect(result.current.email).toBe("user@example.com");
    expect(result.current.password).toBe("secret");
    expect(result.current.showPassword).toBe(true);
    expect(result.current.loading).toBe(true);
  });
});
