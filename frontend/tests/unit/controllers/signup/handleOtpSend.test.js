// @vitest-environment jsdom
// =============================================================================
// tests/unit/controllers/signup/handleOtpSend.test.js
// -----------------------------------------------------------------------------
// Unit tests for useHandleOtpSend: the validation guards (field presence,
// username availability, email format, terms consent), the OTP request,
// the success path (otpSent + otpGenerated) and every error branch.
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
const { axiosPostMock, toastErrorMock } = vi.hoisted(() => ({
  axiosPostMock: vi.fn(),
  toastErrorMock: vi.fn(),
}));

vi.mock("axios", () => ({
  default: { post: (...args) => axiosPostMock(...args), get: vi.fn() },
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
import { useHandleOtpSend } from "../../../../src/controllers/signup/handleOtpSend";

const API_BASE = import.meta.env.VITE_API_BASE_URL;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
const makeArgs = (overrides = {}) => {
  const props = {
    email: "john@example.com",
    username: "john",
    password: "secret",
    agreed: true,
    usernameAvailable: null,
    checkingUsername: false,
    setLoading: vi.fn(),
    setOtpSent: vi.fn(),
    setOtpGenerated: vi.fn(),
    ...overrides,
  };
  return [
    props.email,
    props.username,
    props.password,
    props.agreed,
    props.usernameAvailable,
    props.checkingUsername,
    props.setLoading,
    props.setOtpSent,
    props.setOtpGenerated,
  ];
};

const runOtpSend = async (...args) => {
  const { result } = renderHook(() => useHandleOtpSend(...args));
  await act(async () => {
    await result.current.handleOtpSend();
  });
  return result;
};

// ---------------------------------------------------------------------------
// Suite
// ---------------------------------------------------------------------------
describe("useHandleOtpSend (signup)", () => {
  let consoleSpy;

  beforeEach(() => {
    consoleSpy = vi.spyOn(console, "log").mockImplementation(() => {});
    axiosPostMock.mockReset();
    axiosPostMock.mockResolvedValue({ status: 200, data: { otp: "123456" } });
    toastErrorMock.mockReset();
  });

  afterEach(() => {
    consoleSpy.mockRestore();
  });

  describe("validation guards", () => {
    it("blocks when any of the required fields is missing", async () => {
      const props = makeArgs();

      await runOtpSend("", props[1], props[2], ...props.slice(3));
      expect(toastErrorMock).toHaveBeenLastCalledWith("Please fill in all fields.");

      await runOtpSend(props[0], "", props[2], ...props.slice(3));
      expect(toastErrorMock).toHaveBeenLastCalledWith("Please fill in all fields.");

      await runOtpSend(props[0], props[1], "", ...props.slice(3));
      expect(toastErrorMock).toHaveBeenLastCalledWith("Please fill in all fields.");
      expect(axiosPostMock).not.toHaveBeenCalled();
    });

    it("blocks when the username is already taken", async () => {
      const props = makeArgs();
      await runOtpSend(props[0], props[1], props[2], props[3], false, props[5], ...props.slice(6));

      expect(toastErrorMock).toHaveBeenCalledWith(
        "Username already taken. Please choose another one."
      );
      expect(axiosPostMock).not.toHaveBeenCalled();
    });

    it("blocks while the username availability check is still in flight", async () => {
      const props = makeArgs();
      await runOtpSend(props[0], props[1], props[2], props[3], props[4], true, ...props.slice(6));

      expect(toastErrorMock).toHaveBeenCalledWith(
        "Still checking username availability. Please wait."
      );
      expect(axiosPostMock).not.toHaveBeenCalled();
    });

    it("blocks when the email address is not in a valid format", async () => {
      const props = makeArgs();
      await runOtpSend("not-an-email", props[1], props[2], ...props.slice(3));

      expect(toastErrorMock).toHaveBeenCalledWith(
        "Please enter a valid email address."
      );
      expect(axiosPostMock).not.toHaveBeenCalled();
    });

    it("blocks when the Terms and Privacy Policy is not agreed", async () => {
      const props = makeArgs();
      await runOtpSend(props[0], props[1], props[2], false, ...props.slice(4));

      expect(toastErrorMock).toHaveBeenCalledWith(
        "Please agree to the Terms and Privacy Policy."
      );
      expect(axiosPostMock).not.toHaveBeenCalled();
    });
  });

  describe("OTP request", () => {
    it("posts the credentials, flips the loading flag around the request and arms both OTP slices", async () => {
      const args = makeArgs();
      await runOtpSend(...args);

      expect(axiosPostMock).toHaveBeenCalledTimes(1);
      expect(axiosPostMock).toHaveBeenCalledWith(
        `${API_BASE}/user/send-otp`,
        { email: "john@example.com", username: "john" }
      );
      expect(args[6].mock.calls[0][0]).toBe(true);
      expect(args[6].mock.calls.at(-1)[0]).toBe(false);
      expect(args[7]).toHaveBeenCalledWith("123456");
      expect(args[8]).toHaveBeenCalledWith("123456");
    });

    it("does not arm the OTP slices when the backend returns a non-200 status", async () => {
      axiosPostMock.mockResolvedValueOnce({ status: 401, data: {} });
      const props = makeArgs();

      await runOtpSend(...props);

      expect(props[7]).not.toHaveBeenCalled();
      expect(props[8]).not.toHaveBeenCalled();
      expect(props[6].mock.calls.at(-1)[0]).toBe(false);
    });
  });

  describe("failed requests", () => {
    it("surfaces a dedicated message when the email is already taken (410)", async () => {
      axiosPostMock.mockRejectedValueOnce({
        response: { status: 410 },
      });
      const props = makeArgs();

      await runOtpSend(...props);

      expect(toastErrorMock).toHaveBeenCalledWith("Email already Taken!");
      expect(toastErrorMock).toHaveBeenCalledTimes(1);
      expect(props[6].mock.calls.at(-1)[0]).toBe(false);
    });

    it("surfaces the server-provided message on a 400 response", async () => {
      axiosPostMock.mockRejectedValueOnce({
        response: { status: 400, data: { message: "Password too weak" } },
      });
      const props = makeArgs();

      await runOtpSend(...props);

      expect(toastErrorMock).toHaveBeenCalledWith("Password too weak");
    });

    it("falls back to a generic 400 message when the server omits one", async () => {
      axiosPostMock.mockRejectedValueOnce({
        response: { status: 400, data: {} },
      });
      const props = makeArgs();

      await runOtpSend(...props);

      expect(toastErrorMock).toHaveBeenCalledWith("Invalid request.");
    });

    it("falls back to a generic message when the request has no response", async () => {
      axiosPostMock.mockRejectedValueOnce(new Error("network down"));
      const props = makeArgs();

      await runOtpSend(...props);

      expect(toastErrorMock).toHaveBeenCalledWith("Failed to send OTP.");
      expect(consoleSpy).toHaveBeenCalled();
      expect(props[6].mock.calls.at(-1)[0]).toBe(false);
    });
  });

  it("returns a stable handler identity across renders", async () => {
    const props = makeArgs();
    const { result, rerender } = renderHook(() => useHandleOtpSend(...props));

    await act(async () => {});
    const stable = result.current.handleOtpSend;
    rerender();

    expect(result.current.handleOtpSend).toBe(stable);
  });
});
