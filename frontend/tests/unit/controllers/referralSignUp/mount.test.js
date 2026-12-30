// @vitest-environment jsdom
// =============================================================================
// tests/unit/controllers/referralSignUp/mount.test.js
// -----------------------------------------------------------------------------
// Unit tests for useReferralMount: scroll-to-top on mount and email
// pre-filling from the ?email= invitation query param.
// =============================================================================

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook } from "@testing-library/react";
import { useReferralMount } from "../../../../src/controllers/referralSignUp/mount";

const searchParamsWithEmail = new URLSearchParams("email=invite@example.com");
const searchParamsWithoutEmail = new URLSearchParams("");

describe("useReferralMount", () => {
  let handleScrollTop;
  let setEmail;

  beforeEach(() => {
    handleScrollTop = vi.fn();
    setEmail = vi.fn();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("calls the scroll-to-top handler on mount", () => {
    renderHook(() =>
      useReferralMount(handleScrollTop, searchParamsWithoutEmail, setEmail)
    );

    expect(handleScrollTop).toHaveBeenCalledTimes(1);
  });

  it("pre-fills the email field when an ?email= param is present", () => {
    renderHook(() =>
      useReferralMount(handleScrollTop, searchParamsWithEmail, setEmail)
    );

    expect(setEmail).toHaveBeenCalledTimes(1);
    expect(setEmail).toHaveBeenCalledWith("invite@example.com");
  });

  it("leaves the email field untouched when no ?email= param is present", () => {
    renderHook(() =>
      useReferralMount(
        handleScrollTop,
        searchParamsWithoutEmail,
        setEmail
      )
    );

    expect(setEmail).not.toHaveBeenCalled();
  });

  it("re-runs the email effect when the search params change", () => {
    const { result, rerender } = renderHook(
      ({ params }) =>
        useReferralMount(handleScrollTop, params, setEmail),
      { initialProps: { params: searchParamsWithoutEmail } }
    );

    rerender({ params: searchParamsWithEmail });

    expect(setEmail).toHaveBeenCalledWith("invite@example.com");
    expect(result.current).toEqual({});
  });

  it("returns an empty object", () => {
    const { result } = renderHook(() =>
      useReferralMount(handleScrollTop, searchParamsWithoutEmail, setEmail)
    );

    expect(result.current).toEqual({});
  });
});
