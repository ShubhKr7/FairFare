// @vitest-environment jsdom
// =============================================================================
// tests/unit/hooks/signup/useSignupStates.test.js
// -----------------------------------------------------------------------------
// Unit tests for the sign-up state hooks: form fields, OTP, loading,
// modal, legal-docs, username-availability slices and the combined hook.
// =============================================================================

import { describe, it, expect } from "vitest";
import { act, renderHook } from "@testing-library/react";
import {
  useSignupFormState,
  useOtpState,
  useSignupLoadingState,
  useModalState,
  useLegalDocsState,
  useUsernameCheckState,
  useSignupStates,
} from "../../../../src/hooks/signup/useSignupStates";

// ---------------------------------------------------------------------------
// useSignupFormState
// ---------------------------------------------------------------------------
describe("useSignupFormState", () => {
  it("initialises empty fields with the password hidden and consent off", () => {
    const { result } = renderHook(() => useSignupFormState());

    expect(result.current).toMatchObject({
      username: "",
      email: "",
      password: "",
      showPassword: false,
      agreed: false,
    });
  });

  it("updates the fields through their setters", () => {
    const { result } = renderHook(() => useSignupFormState());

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
    const { result } = renderHook(() => useSignupFormState());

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
    const { result, rerender } = renderHook(() => useSignupFormState());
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
// useSignupLoadingState
// ---------------------------------------------------------------------------
describe("useSignupLoadingState", () => {
  it("starts idle and flips through its setter", () => {
    const { result } = renderHook(() => useSignupLoadingState());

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
// useModalState
// ---------------------------------------------------------------------------
describe("useModalState", () => {
  it("initialises every modal flag at its resting value", () => {
    const { result } = renderHook(() => useModalState());

    expect(result.current).toMatchObject({
      activeModal: null,
      isSummarizing: false,
      showSummary: false,
      thinkingText: "",
      summaryTemplateIndex: 0,
    });
  });

  it("updates every flag through its setter", () => {
    const { result } = renderHook(() => useModalState());

    act(() => {
      result.current.setActiveModal("privacy");
      result.current.setIsSummarizing(true);
      result.current.setShowSummary(true);
      result.current.setThinkingText("Reading document...");
      result.current.setSummaryTemplateIndex(2);
    });

    expect(result.current.activeModal).toBe("privacy");
    expect(result.current.isSummarizing).toBe(true);
    expect(result.current.showSummary).toBe(true);
    expect(result.current.thinkingText).toBe("Reading document...");
    expect(result.current.summaryTemplateIndex).toBe(2);
  });
});

// ---------------------------------------------------------------------------
// useLegalDocsState
// ---------------------------------------------------------------------------
describe("useLegalDocsState", () => {
  it("initialises with no documents and the loader on", () => {
    const { result } = renderHook(() => useLegalDocsState());

    expect(result.current).toMatchObject({
      termsContent: null,
      privacyContent: null,
      loadingDocs: true,
    });
  });

  it("stores fetched documents and flips the loader through its setters", () => {
    const { result } = renderHook(() => useLegalDocsState());

    act(() => {
      result.current.setTermsContent({ version: "1.0", content: "# Terms" });
      result.current.setPrivacyContent({ version: "2.0", content: "# Privacy" });
      result.current.setLoadingDocs(false);
    });

    expect(result.current.termsContent).toEqual({
      version: "1.0",
      content: "# Terms",
    });
    expect(result.current.privacyContent).toEqual({
      version: "2.0",
      content: "# Privacy",
    });
    expect(result.current.loadingDocs).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// useUsernameCheckState
// ---------------------------------------------------------------------------
describe("useUsernameCheckState", () => {
  it("initialises with no availability result and no check in flight", () => {
    const { result } = renderHook(() => useUsernameCheckState());

    expect(result.current).toMatchObject({
      usernameAvailable: null,
      checkingUsername: false,
    });
  });

  it("updates the flags through their setters", () => {
    const { result } = renderHook(() => useUsernameCheckState());

    act(() => {
      result.current.setUsernameAvailable(true);
      result.current.setCheckingUsername(true);
    });

    expect(result.current.usernameAvailable).toBe(true);
    expect(result.current.checkingUsername).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// useSignupStates (combined)
// ---------------------------------------------------------------------------
describe("useSignupStates", () => {
  it("exposes every slice and setter in one object", () => {
    const { result } = renderHook(() => useSignupStates());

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
      activeModal: null,
      isSummarizing: false,
      showSummary: false,
      thinkingText: "",
      summaryTemplateIndex: 0,
      termsContent: null,
      privacyContent: null,
      loadingDocs: true,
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
      "setActiveModal",
      "setIsSummarizing",
      "setShowSummary",
      "setThinkingText",
      "setSummaryTemplateIndex",
      "setTermsContent",
      "setPrivacyContent",
      "setLoadingDocs",
      "setUsernameAvailable",
      "setCheckingUsername",
    ]) {
      expect(typeof result.current[setter]).toBe("function");
    }
  });

  it("drives every slice through the combined setters", () => {
    const { result } = renderHook(() => useSignupStates());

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
      result.current.setActiveModal("terms");
      result.current.setIsSummarizing(true);
      result.current.setShowSummary(true);
      result.current.setThinkingText("Analyzing legal clauses...");
      result.current.setSummaryTemplateIndex(1);
      result.current.setTermsContent({ version: "1.0" });
      result.current.setPrivacyContent({ version: "2.0" });
      result.current.setLoadingDocs(false);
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
      activeModal: "terms",
      isSummarizing: true,
      showSummary: true,
      thinkingText: "Analyzing legal clauses...",
      summaryTemplateIndex: 1,
      termsContent: { version: "1.0" },
      privacyContent: { version: "2.0" },
      loadingDocs: false,
      usernameAvailable: true,
      checkingUsername: true,
    });
  });
});
