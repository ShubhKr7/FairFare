// @vitest-environment jsdom
// =============================================================================
// tests/unit/controllers/login/handleLoginSubmit.test.js
// -----------------------------------------------------------------------------
// Unit tests for useHandleLoginSubmit: credential validation, API call,
// session cookie storage, app-lock sync and post-login redirect.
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
const {
  axiosPostMock,
  cookieSetMock,
  cookieRemoveMock,
  fetchAppLockStateMock,
} = vi.hoisted(() => ({
  axiosPostMock: vi.fn(),
  cookieSetMock: vi.fn(),
  cookieRemoveMock: vi.fn(),
  fetchAppLockStateMock: vi.fn(async () => ({ appLockEnabled: false })),
}));

vi.mock("axios", () => ({
  default: { post: (...args) => axiosPostMock(...args) },
}));

vi.mock("js-cookie", () => ({
  default: {
    get: vi.fn(),
    set: (...args) => cookieSetMock(...args),
    remove: (...args) => cookieRemoveMock(...args),
  },
}));

// The toast module is mocked with an inline construction: the factory runs
// during hoisted module resolution, so it cannot reference module-scope consts.
vi.mock("react-hot-toast", () => {
  const toast = Object.assign(vi.fn(), {
    error: vi.fn(),
    success: vi.fn(),
    loading: vi.fn(),
    dismiss: vi.fn(),
  });
  return { default: toast, toast };
});

vi.mock("../../../../src/utils/appLock", () => ({
  fetchAppLockState: (...args) => fetchAppLockStateMock(...args),
}));

// ---------------------------------------------------------------------------
// Imports (after mocks are declared)
// ---------------------------------------------------------------------------
import { toast } from "react-hot-toast";
import { useHandleLoginSubmit } from "../../../../src/controllers/login/handleLoginSubmit";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
const makeSubmitEvent = () => ({ preventDefault: vi.fn() });

const runSubmit = async (hook, navigate, email, password, setLoading) => {
  const event = makeSubmitEvent();
  await act(async () => {
    await hook.current.handleSubmit(event);
  });
  return { event };
};

// ---------------------------------------------------------------------------
// Suite
// ---------------------------------------------------------------------------
describe("useHandleLoginSubmit", () => {
  const navigate = vi.fn();
  const setLoading = vi.fn();

  beforeEach(() => {
    vi.resetAllMocks();
    axiosPostMock.mockResolvedValue({
      data: { user: { _id: "user_123" }, token: "jwt-token" },
    });
    fetchAppLockStateMock.mockClear();
    fetchAppLockStateMock.mockResolvedValue({ appLockEnabled: false });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("missing credentials", () => {
    it("rejects an empty email with a toast and no API call", async () => {
      const { result } = renderHook(() =>
        useHandleLoginSubmit("", "secret", navigate, "/dashboard", setLoading)
      );

      await runSubmit(result, navigate, "", "secret", setLoading);

      expect(toast.error).toHaveBeenCalledWith("Please fill in all fields.");
      expect(axiosPostMock).not.toHaveBeenCalled();
      expect(setLoading).not.toHaveBeenCalled();
    });

    it("rejects an empty password with a toast and no API call", async () => {
      const { result } = renderHook(() =>
        useHandleLoginSubmit("user@example.com", "", navigate, "/dashboard", setLoading)
      );

      await runSubmit(result, navigate, "user@example.com", "", setLoading);

      expect(toast.error).toHaveBeenCalledWith("Please fill in all fields.");
      expect(axiosPostMock).not.toHaveBeenCalled();
    });
  });

  describe("successful login", () => {
    it("stores session cookies, syncs app lock and navigates", async () => {
      const { result } = renderHook(() =>
        useHandleLoginSubmit(
          "user@example.com",
          "secret",
          navigate,
          "/dashboard",
          setLoading
        )
      );

      const { event } = await runSubmit(
        result,
        navigate,
        "user@example.com",
        "secret",
        setLoading
      );

      expect(event.preventDefault).toHaveBeenCalled();
      expect(axiosPostMock).toHaveBeenCalledTimes(1);
      expect(axiosPostMock).toHaveBeenCalledWith(
        expect.stringContaining("/user/log-in"),
        { email: "user@example.com", password: "secret" }
      );
      expect(cookieSetMock).toHaveBeenCalledWith("id", "user_123", {
        expires: 365,
      });
      expect(cookieSetMock).toHaveBeenCalledWith(
        "authToken",
        "jwt-token",
        expect.objectContaining({
          expires: 365,
          secure: expect.any(Boolean),
          sameSite: "strict",
        })
      );
      expect(fetchAppLockStateMock).toHaveBeenCalledTimes(1);
      expect(navigate).toHaveBeenCalledTimes(1);
      expect(navigate).toHaveBeenCalledWith("/dashboard");
      expect(setLoading).toHaveBeenCalledTimes(2);
      expect(setLoading.mock.calls[0][0]).toBe(true);
      expect(setLoading.mock.calls[1][0]).toBe(false);
    });

    it("skips the authToken cookie when the server omits a token", async () => {
      axiosPostMock.mockResolvedValue({
        data: { user: { _id: "user_123" }, token: undefined },
      });

      const { result } = renderHook(() =>
        useHandleLoginSubmit(
          "user@example.com",
          "secret",
          navigate,
          "/dashboard",
          setLoading
        )
      );

      await runSubmit(result, navigate, "user@example.com", "secret", setLoading);

      expect(cookieSetMock).toHaveBeenCalledTimes(1);
      expect(cookieSetMock).toHaveBeenCalledWith("id", "user_123", {
        expires: 365,
      });
      expect(navigate).toHaveBeenCalledWith("/dashboard");
    });

    it("stops gracefully when the response carries no user object", async () => {
      axiosPostMock.mockResolvedValue({ data: {} });

      const { result } = renderHook(() =>
        useHandleLoginSubmit(
          "user@example.com",
          "secret",
          navigate,
          "/dashboard",
          setLoading
        )
      );

      await runSubmit(result, navigate, "user@example.com", "secret", setLoading);

      expect(cookieSetMock).not.toHaveBeenCalled();
      expect(fetchAppLockStateMock).not.toHaveBeenCalled();
      expect(navigate).not.toHaveBeenCalled();
      expect(setLoading).toHaveBeenCalledTimes(2);
      expect(setLoading.mock.calls[1][0]).toBe(false);
    });
  });

  describe("failed login", () => {
    it("shows the server error message when one is provided", async () => {
      axiosPostMock.mockRejectedValue({
        response: { data: { message: "Invalid credentials" } },
      });

      const { result } = renderHook(() =>
        useHandleLoginSubmit(
          "user@example.com",
          "secret",
          navigate,
          "/dashboard",
          setLoading
        )
      );

      await runSubmit(result, navigate, "user@example.com", "secret", setLoading);

      expect(toast.error).toHaveBeenCalledWith("Invalid credentials");
      expect(cookieSetMock).not.toHaveBeenCalled();
      expect(navigate).not.toHaveBeenCalled();
      expect(setLoading.mock.calls.at(-1)[0]).toBe(false);
    });

    it("falls back to a generic error when the response has no message", async () => {
      axiosPostMock.mockRejectedValue({});

      const { result } = renderHook(() =>
        useHandleLoginSubmit(
          "user@example.com",
          "secret",
          navigate,
          "/dashboard",
          setLoading
        )
      );

      await runSubmit(result, navigate, "user@example.com", "secret", setLoading);

      expect(toast.error).toHaveBeenCalledWith("Login failed");
      expect(navigate).not.toHaveBeenCalled();
    });
  });
});
