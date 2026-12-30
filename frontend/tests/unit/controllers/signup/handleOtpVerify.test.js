// @vitest-environment jsdom
// =============================================================================
// tests/unit/controllers/signup/handleOtpVerify.test.js
// -----------------------------------------------------------------------------
// Unit tests for useHandleOtpVerify: the verify-otp request, the cookie
// storage on success (id always, authToken only when a token is returned),
// the post-verify redirect, and the failure path.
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

// ---------------------------------------------------------------------------
// Module mocks — shared mocks live in vi.hoisted so the vi.mock factories
// (hoisted above module-scope declarations) can reference them safely.
// ---------------------------------------------------------------------------
const { axiosPostMock, cookieSetMock, toastErrorMock } = vi.hoisted(() => ({
  axiosPostMock: vi.fn(),
  cookieSetMock: vi.fn(),
  toastErrorMock: vi.fn(),
}));

vi.mock("axios", () => ({
  default: { post: (...args) => axiosPostMock(...args), get: vi.fn() },
}));

vi.mock("js-cookie", () => ({
  default: {
    get: vi.fn(),
    set: (...args) => cookieSetMock(...args),
    remove: vi.fn(),
  },
}));

vi.mock("react-hot-toast", () => {
  const toast = Object.assign(vi.fn(), {
    error: (...args) => toastErrorMock(...args),
    success: vi.fn(),
    loading: vi.fn(),
    dismiss: vi.fn(),
  });
  return { default: toast, toast };
});

// ---------------------------------------------------------------------------
// Imports (after mocks are declared)
// ---------------------------------------------------------------------------
import { useHandleOtpVerify } from "../../../../src/controllers/signup/handleOtpVerify";

const API_BASE = import.meta.env.VITE_API_BASE_URL;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
const runVerify = async (
  navigate = vi.fn(),
  overrides = {}
) => {
  const email = overrides.email ?? "john@example.com";
  const otp = overrides.otp ?? "123456";
  const otpGenerated = overrides.otpGenerated ?? "123456";
  const password = overrides.password ?? "secret";
  const username = overrides.username ?? "john";

  const { result } = renderHook(() =>
    useHandleOtpVerify(email, otp, otpGenerated, password, username, navigate)
  );
  await act(async () => {
    await result.current.handleOtpVerify();
  });
  return { navigate };
};

// ---------------------------------------------------------------------------
// Suite
// ---------------------------------------------------------------------------
describe("useHandleOtpVerify (signup)", () => {
  let consoleSpy;

  beforeEach(() => {
    consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    axiosPostMock.mockReset();
    axiosPostMock.mockResolvedValue({
      status: 200,
      data: { id: "user_123", token: "jwt-token" },
    });
    cookieSetMock.mockReset();
    toastErrorMock.mockReset();
  });

  afterEach(() => {
    consoleSpy.mockRestore();
  });

  it("posts the full credential set to verify-otp", async () => {
    await runVerify();

    expect(axiosPostMock).toHaveBeenCalledTimes(1);
    expect(axiosPostMock).toHaveBeenCalledWith(
      `${API_BASE}/user/verify-otp`,
      {
        email: "john@example.com",
        otp: "123456",
        otpGenerated: "123456",
        password: "secret",
        username: "john",
      }
    );
  });

  it("stores the id and JWT cookies and redirects to setup-profile on success", async () => {
    const { navigate } = await runVerify();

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
    axiosPostMock.mockResolvedValueOnce({
      status: 200,
      data: { id: "user_123" },
    });
    const { navigate } = await runVerify();

    expect(cookieSetMock).toHaveBeenCalledTimes(1);
    expect(cookieSetMock).toHaveBeenCalledWith("id", "user_123", {
      expires: 365,
    });
    expect(navigate).toHaveBeenCalledWith("/setup-profile");
  });

  it("does nothing when the backend returns a non-200 status", async () => {
    axiosPostMock.mockResolvedValueOnce({ status: 401, data: {} });
    const { navigate } = await runVerify();

    expect(cookieSetMock).not.toHaveBeenCalled();
    expect(navigate).not.toHaveBeenCalled();
    expect(toastErrorMock).not.toHaveBeenCalled();
  });

  it("reports a rejected request through a toast and a console error", async () => {
    axiosPostMock.mockRejectedValueOnce(new Error("network down"));
    const { navigate } = await runVerify();

    expect(toastErrorMock).toHaveBeenCalledWith("OTP verification failed.");
    expect(consoleSpy).toHaveBeenCalledWith(
      "Error verifying OTP:",
      expect.any(Error)
    );
    expect(cookieSetMock).not.toHaveBeenCalled();
    expect(navigate).not.toHaveBeenCalled();
  });

  it("returns a stable handler identity across renders", async () => {
    const navigate = vi.fn();
    const { result, rerender } = renderHook(() =>
      useHandleOtpVerify(
        "john@example.com",
        "123456",
        "123456",
        "secret",
        "john",
        navigate
      )
    );

    await act(async () => {});
    const stable = result.current.handleOtpVerify;
    rerender();

    expect(result.current.handleOtpVerify).toBe(stable);
  });
});
