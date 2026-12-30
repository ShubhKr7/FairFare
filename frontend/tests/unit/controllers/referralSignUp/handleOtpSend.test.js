// @vitest-environment jsdom
// =============================================================================
// tests/unit/controllers/referralSignUp/handleOtpSend.test.js
// -----------------------------------------------------------------------------
// Unit tests for useHandleOtpSend: field/consent validation guards, the
// OTP request, the success flag and the per-status error toasts.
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

// ---------------------------------------------------------------------------
// Module mocks
// ---------------------------------------------------------------------------
const { apiPostMock, toastErrorMock, toastSuccessMock } = vi.hoisted(() => ({
  apiPostMock: vi.fn(),
  toastErrorMock: vi.fn(),
  toastSuccessMock: vi.fn(),
}));

vi.mock("../../../../src/utils/api", () => ({
  default: { post: (...args) => apiPostMock(...args) },
}));

vi.mock("react-hot-toast", () => {
  const toast = Object.assign(vi.fn(), {
    error: (...args) => toastErrorMock(...args),
    success: (...args) => toastSuccessMock(...args),
    loading: vi.fn(),
    dismiss: vi.fn(),
  });
  return { default: toast, toast };
});

import { useHandleOtpSend } from "../../../../src/controllers/referralSignUp/handleOtpSend";

// The source reads this same variable at module-load time, so mirroring it
// here keeps the expected URL exact.
const API_BASE = import.meta.env.VITE_API_BASE_URL;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
const validArgs = {
  email: "user@example.com",
  username: "john",
  password: "secret",
  usernameAvailable: true,
  checkingUsername: false,
  agreed: true,
};

const renderOtpSend = (overrides = {}) => {
  const ctx = {
    setLoading: vi.fn(),
    setOtpSent: vi.fn(),
    setOtpGenerated: vi.fn(),
    ...validArgs,
    ...overrides,
  };
  const { result, rerender } = renderHook((props = ctx) => useHandleOtpSend(props), {
    initialProps: ctx,
  });
  const send = async () => {
    await act(async () => {
      await result.current.handleOtpSend();
    });
  };
  return { ctx, result, send, rerender };
};

// ---------------------------------------------------------------------------
// Suite
// ---------------------------------------------------------------------------
describe("useHandleOtpSend", () => {
  let alertSpy;

  beforeEach(() => {
    alertSpy = vi.spyOn(window, "alert");
    apiPostMock.mockReset();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("validation guards", () => {
    it("alerts when email, username or password are missing", async () => {
      const { send } = renderOtpSend({ email: "", username: "", password: "" });

      await send();

      expect(alertSpy).toHaveBeenCalledTimes(1);
      expect(alertSpy).toHaveBeenCalledWith("Please fill in all fields.");
      expect(apiPostMock).not.toHaveBeenCalled();
    });

    it.each([
      ["email", { email: "" }],
      ["username", { username: "" }],
      ["password", { password: "" }],
    ])("alerts when %s is empty", async (_, override) => {
      const { send } = renderOtpSend(override);

      await send();

      expect(alertSpy).toHaveBeenCalledWith("Please fill in all fields.");
      expect(apiPostMock).not.toHaveBeenCalled();
    });

    it("blocks the send until the Terms & Privacy policy is agreed", async () => {
      const { send } = renderOtpSend({ agreed: false });

      await send();

      expect(toastErrorMock).toHaveBeenCalledWith(
        "Please agree to the Terms and Privacy Policy."
      );
      expect(apiPostMock).not.toHaveBeenCalled();
    });

    it("blocks the send when the username is already taken", async () => {
      const { send } = renderOtpSend({ usernameAvailable: false });

      await send();

      expect(toastErrorMock).toHaveBeenCalledWith(
        "Username already taken. Please choose another one."
      );
      expect(apiPostMock).not.toHaveBeenCalled();
    });

    it("blocks the send while the username check is still running", async () => {
      const { send } = renderOtpSend({ checkingUsername: true });

      await send();

      expect(toastErrorMock).toHaveBeenCalledWith(
        "Still checking username availability. Please wait."
      );
      expect(apiPostMock).not.toHaveBeenCalled();
    });

    it("rejects malformed email addresses", async () => {
      const { send } = renderOtpSend({ email: "not-an-email" });

      await send();

      expect(toastErrorMock).toHaveBeenCalledWith(
        "Please enter a valid email address."
      );
      expect(apiPostMock).not.toHaveBeenCalled();
    });
  });

  describe("successful send", () => {
    it("posts the request and flags the OTP section", async () => {
      apiPostMock.mockResolvedValue({
        status: 200,
        data: { otp: "987654" },
      });
      const { ctx, send } = renderOtpSend();

      await send();

      expect(apiPostMock).toHaveBeenCalledTimes(1);
      expect(apiPostMock).toHaveBeenCalledWith(`${API_BASE}/user/send-otp`, {
        email: validArgs.email,
        username: validArgs.username,
      });
      expect(ctx.setOtpSent).toHaveBeenCalledWith("987654");
      expect(ctx.setOtpGenerated).toHaveBeenCalledWith("987654");
      expect(ctx.setLoading).toHaveBeenNthCalledWith(1, true);
      expect(ctx.setLoading).toHaveBeenLastCalledWith(false);
      expect(alertSpy).not.toHaveBeenCalled();
    });

    it("does not flag the OTP section when the backend returns a non-200 status", async () => {
      apiPostMock.mockResolvedValue({ status: 404, data: {} });
      const { ctx, send } = renderOtpSend();

      await send();

      expect(ctx.setOtpSent).not.toHaveBeenCalled();
      expect(ctx.setOtpGenerated).not.toHaveBeenCalled();
      expect(ctx.setLoading).toHaveBeenLastCalledWith(false);
    });
  });

  describe("error handling", () => {
    it("toasts a dedicated message for a 410 (email already taken)", async () => {
      apiPostMock.mockRejectedValue({
        response: { status: 410 },
      });
      const { ctx, send } = renderOtpSend();

      await send();

      expect(toastErrorMock).toHaveBeenCalledWith("Email already Taken!");
      expect(ctx.setLoading).toHaveBeenLastCalledWith(false);
    });

    it("surfaces the server message for a 400 response", async () => {
      apiPostMock.mockRejectedValue({
        response: { status: 400, data: { message: "Email already in use" } },
      });
      const { send } = renderOtpSend();

      await send();

      expect(toastErrorMock).toHaveBeenCalledWith("Email already in use");
    });

    it("falls back to a generic message for a 400 response without one", async () => {
      apiPostMock.mockRejectedValue({
        response: { status: 400 },
      });
      const { send } = renderOtpSend();

      await send();

      expect(toastErrorMock).toHaveBeenCalledWith("Invalid request.");
    });

    it("toasts a generic failure for non-response errors", async () => {
      apiPostMock.mockRejectedValue(new Error("network down"));
      const { ctx, send } = renderOtpSend();

      await send();

      expect(toastErrorMock).toHaveBeenCalledWith("Failed to send OTP.");
      expect(ctx.setLoading).toHaveBeenLastCalledWith(false);
    });
  });

  it("returns a stable handler identity across renders", async () => {
    const { result, rerender } = renderOtpSend();
    const stable = result.current.handleOtpSend;
    // Call the handler once to ensure it runs, then rerender the hook.
    await act(async () => {
      await result.current.handleOtpSend();
    });
    rerender(); // props unchanged, same hook instance

    expect(result.current.handleOtpSend).toBe(stable);
  });
});
