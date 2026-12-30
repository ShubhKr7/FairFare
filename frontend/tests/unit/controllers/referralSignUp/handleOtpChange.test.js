// @vitest-environment jsdom
// =============================================================================
// tests/unit/controllers/referralSignUp/handleOtpChange.test.js
// -----------------------------------------------------------------------------
// Unit tests for useHandleOtpChange: accepts only values that are digits
// (and at most 6 of them).
// =============================================================================

import { describe, it, expect, vi } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useHandleOtpChange } from "../../../../src/controllers/referralSignUp/handleOtpChange";

const makeEvent = (value) => ({ target: { value } });

describe("useHandleOtpChange", () => {
  it("accepts values made up of up to six digits", () => {
    const setOtp = vi.fn();
    const { result } = renderHook(() => useHandleOtpChange(setOtp));

    act(() => {
      result.current.handleOtpChange(makeEvent(""));
      result.current.handleOtpChange(makeEvent("1"));
      result.current.handleOtpChange(makeEvent("123456"));
    });

    expect(setOtp).toHaveBeenCalledTimes(3);
    expect(setOtp).toHaveBeenNthCalledWith(1, "");
    expect(setOtp).toHaveBeenNthCalledWith(2, "1");
    expect(setOtp).toHaveBeenNthCalledWith(3, "123456");
  });

  it("rejects values containing non-digit characters", () => {
    const setOtp = vi.fn();
    const { result } = renderHook(() => useHandleOtpChange(setOtp));

    act(() => {
      result.current.handleOtpChange(makeEvent("12a45"));
      result.current.handleOtpChange(makeEvent("12 34"));
    });

    expect(setOtp).not.toHaveBeenCalled();
  });

  it("rejects values longer than six characters", () => {
    const setOtp = vi.fn();
    const { result } = renderHook(() => useHandleOtpChange(setOtp));

    act(() => {
      result.current.handleOtpChange(makeEvent("1234567"));
    });

    expect(setOtp).not.toHaveBeenCalled();
  });

  it("returns a stable handler identity across renders", () => {
    const setOtp = vi.fn();
    const { result, rerender } = renderHook(() => useHandleOtpChange(setOtp));
    const stable = result.current.handleOtpChange;
    rerender();

    expect(result.current.handleOtpChange).toBe(stable);
  });
});
