// @vitest-environment jsdom
// =============================================================================
// tests/unit/controllers/referralSignUp/handleOtpVerify.test.js
// -----------------------------------------------------------------------------
// Unit tests for useHandleOtpVerify: the "Verify & Complete" controller —
// OTP exchange, cookie storage and the redirect into profile setup.
// =============================================================================

import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
  afterEach,
} from "vitest";
import { renderHook, act } from "@testing-library/react";

const { apiPostMock, cookieSetMock } = vi.hoisted(() => ({
  apiPostMock: vi.fn(),
  cookieSetMock: vi.fn(),
}));

vi.mock("../../../../src/utils/api", () => ({
  default: { post: (...args) => apiPostMock(...args) },
}));

vi.mock("js-cookie", () => ({
  default: {
    get: vi.fn(),
    set: (...args) => cookieSetMock(...args),
    remove: vi.fn(),
  },
}));

import { useHandleOtpVerify } from "../../../../src/controllers/referralSignUp/handleOtpVerify";

// The source reads this same variable at module-load time, so mirroring it
// here keeps the expected URL exact.
const API_BASE = import.meta.env.VITE_API_BASE_URL;

const args = {
  email: "user@example.com",
  otp: "123456",
  otpGenerated: "123456",
  password: "secret",
  username: "john",
  referId: "ref_42",
};

const runVerify = async (hook, navigate) => {
  await act(async () => {
    await hook.current.handleOtpVerify();
  });
  return navigate;
};

describe("useHandleOtpVerify", () => {
  let navigate;
  let consoleSpy;

  beforeEach(() => {
    navigate = vi.fn();
    consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    consoleSpy.mockRestore();
  });

  describe("successful verification", () => {
    it("posts the OTP payload, stores both cookies and redirects", async () => {
      apiPostMock.mockResolvedValue({
        status: 200,
        data: { id: "user_123", token: "jwt-token" },
      });

      const { result } = renderHook(() =>
        useHandleOtpVerify({ ...args, navigate })
      );
      await runVerify(result, navigate);

      expect(apiPostMock).toHaveBeenCalledTimes(1);
      expect(apiPostMock).toHaveBeenCalledWith(
        `${API_BASE}/user/verify-otp`,
        expect.objectContaining({
          email: args.email,
          otp: args.otp,
          otpGenerated: args.otpGenerated,
          password: args.password,
          username: args.username,
          referId: args.referId,
        })
      );
      expect(cookieSetMock).toHaveBeenNthCalledWith(1, "id", "user_123", {
        expires: 365,
      });
      expect(cookieSetMock).toHaveBeenNthCalledWith(2, "authToken", "jwt-token", {
        expires: 365,
        secure: true,
        sameSite: "strict",
      });
      expect(navigate).toHaveBeenCalledTimes(1);
      expect(navigate).toHaveBeenCalledWith("/setup-profile");
    });

    it("skips the authToken cookie when the server omits a token", async () => {
      apiPostMock.mockResolvedValue({
        status: 200,
        data: { id: "user_123" },
      });

      const { result } = renderHook(() =>
        useHandleOtpVerify({ ...args, navigate })
      );
      await runVerify(result, navigate);

      expect(cookieSetMock).toHaveBeenCalledTimes(1);
      expect(cookieSetMock).toHaveBeenCalledWith("id", "user_123", {
        expires: 365,
      });
      expect(navigate).toHaveBeenCalledWith("/setup-profile");
    });

    it("does nothing when the backend returns a non-200 status", async () => {
      apiPostMock.mockResolvedValue({ status: 400, data: {} });

      const { result } = renderHook(() =>
        useHandleOtpVerify({ ...args, navigate })
      );
      await runVerify(result, navigate);

      expect(cookieSetMock).not.toHaveBeenCalled();
      expect(navigate).not.toHaveBeenCalled();
    });
  });

  describe("failed verification", () => {
    it("alerts the user when the request rejects", async () => {
      apiPostMock.mockRejectedValue(new Error("network down"));
      const alertSpy = vi.spyOn(window, "alert");

      const { result } = renderHook(() =>
        useHandleOtpVerify({ ...args, navigate })
      );
      await runVerify(result, navigate);

      expect(alertSpy).toHaveBeenCalledTimes(1);
      expect(alertSpy).toHaveBeenCalledWith("OTP verification failed.");
      expect(consoleSpy).toHaveBeenCalledWith(
        "Error verifying OTP:",
        expect.any(Error)
      );
      expect(cookieSetMock).not.toHaveBeenCalled();
      expect(navigate).not.toHaveBeenCalled();
    });
  });

  it("returns a stable handler identity across renders", () => {
    const { result, rerender } = renderHook(() =>
      useHandleOtpVerify({ ...args, navigate })
    );
    const stable = result.current.handleOtpVerify;
    rerender();

    expect(result.current.handleOtpVerify).toBe(stable);
  });
});
