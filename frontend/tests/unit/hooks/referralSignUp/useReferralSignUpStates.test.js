// @vitest-environment jsdom
// =============================================================================
// tests/unit/hooks/referralSignUp/useReferralSignUpStates.test.js
// -----------------------------------------------------------------------------
// Unit tests for the referral sign-up state hooks: form fields, OTP,
// loading, username-availability slices and the combined hook.
// =============================================================================

import { describe, it, expect } from "vitest";
import { act, renderHook } from "@testing-library/react";
import {
  useReferralFormState,
  useOtpState,
  useReferralLoadingState,
  useUsernameAvailabilityState,
  useReferralSignUpStates,
} from "../../../../src/hooks/referralSignUp/useReferralSignUpStates";

// ---------------------------------------------------------------------------
// useReferralFormState
// ---------------------------------------------------------------------------
describe("useReferralFormState", () => {
  it("initialises empty fields with the password hidden and consent off", () => {
    const { result } = renderHook(() => useReferralFormState());

    expect(result.current).toMatchObject({
      username: "",
      email: "",
      password: "",
      showPassword: false,
      agreed: false,
    });
  });

  it("updates the fields through their setters", () => {
    const { result } = renderHook(() => useReferralFormState());

    act(() => {
      result.current.setUserName("john");
      result.current.setEmail("john@example.com");
      result.current.setPassword("secret");
      result.current.setAgreed(true);
    });

    expect(result.current.username).toBe("john");
    expect(result.current.email).toBe("john@example.com");
    expect(result.current.password).toBe("secret");
    expect(result.current.agreed).toBe(true);
  });

  it("toggles the password visibility flag in both directions", () => {
    const { result } = renderHook(() => useReferralFormState());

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
    const { result, rerender } = renderHook(() => useReferralFormState());
    const stable = result.current.toggleShowPassword;

    rerender();

    expect(result.current.toggleShowPassword).toBe(stable);
  });
});

// ---------------------------------------------------------------------------
// useOtpState
// ---------------------------------------------------------------------------
describe("useOtpState", () => {
  it("initialises an empty OTP with nothing sent yet", () => {
    const { result } = renderHook(() => useOtpState());

    expect(result.current).toMatchObject({
      otp: "",
      otpSent: false,
      otpGenerated: "",
    });
  });

  it("updates the OTP values through their setters", () => {
    const { result } = renderHook(() => useOtpState());

    act(() => {
      result.current.setOtp("123456");
      result.current.setOtpSent(true);
      result.current.setOtpGenerated("123456");
    });

    expect(result.current.otp).toBe("123456");
    expect(result.current.otpSent).toBe(true);
    expect(result.current.otpGenerated).toBe("123456");
  });
});

// ---------------------------------------------------------------------------
// useReferralLoadingState
// ---------------------------------------------------------------------------
describe("useReferralLoadingState", () => {
  it("starts idle and flips through its setter", () => {
    const { result } = renderHook(() => useReferralLoadingState());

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
// useUsernameAvailabilityState
// ---------------------------------------------------------------------------
describe("useUsernameAvailabilityState", () => {
  it("initialises with no availability result and no check in flight", () => {
    const { result } = renderHook(() => useUsernameAvailabilityState());

    expect(result.current).toMatchObject({
      usernameAvailable: null,
      checkingUsername: false,
    });
  });

  it("updates the flags through their setters", () => {
    const { result } = renderHook(() => useUsernameAvailabilityState());

    act(() => {
      result.current.setUsernameAvailable(true);
      result.current.setCheckingUsername(true);
    });

    expect(result.current.usernameAvailable).toBe(true);
    expect(result.current.checkingUsername).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// useReferralSignUpStates (combined)
// ---------------------------------------------------------------------------
describe("useReferralSignUpStates", () => {
  it("exposes every slice and setter in one object", () => {
    const { result } = renderHook(() => useReferralSignUpStates());

    expect(result.current).toMatchObject({
      username: "",
      email: "",
      password: "",
      showPassword: false,
      agreed: false,
      otp: "",
      otpSent: false,
      otpGenerated: "",
      loading: false,
      usernameAvailable: null,
      checkingUsername: false,
    });
    for (const setter of [
      "setUserName",
      "setEmail",
      "setPassword",
      "toggleShowPassword",
      "setAgreed",
      "setOtp",
      "setOtpSent",
      "setOtpGenerated",
      "setLoading",
      "setUsernameAvailable",
      "setCheckingUsername",
    ]) {
      expect(typeof result.current[setter]).toBe("function");
    }
  });

  it("drives every slice through the combined setters", () => {
    const { result } = renderHook(() => useReferralSignUpStates());

    act(() => {
      result.current.setUserName("john");
      result.current.setEmail("john@example.com");
      result.current.setPassword("secret");
      result.current.toggleShowPassword();
      result.current.setAgreed(true);
      result.current.setOtp("123456");
      result.current.setOtpSent(true);
      result.current.setOtpGenerated("123456");
      result.current.setLoading(true);
      result.current.setUsernameAvailable(true);
      result.current.setCheckingUsername(true);
    });

    expect(result.current).toMatchObject({
      username: "john",
      email: "john@example.com",
      password: "secret",
      showPassword: true,
      agreed: true,
      otp: "123456",
      otpSent: true,
      otpGenerated: "123456",
      loading: true,
      usernameAvailable: true,
      checkingUsername: true,
    });
  });
});
