// @vitest-environment jsdom
// =============================================================================
// tests/unit/controllers/login/handleGoogleAuth.test.js
// -----------------------------------------------------------------------------
// Unit tests for useHandleGoogleAuth: Firebase popup sign-in, the backend
// token exchange, cookie storage and post-auth redirect.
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
  apiPostMock,
  signInWithPopupMock,
  getIdTokenMock,
  cookieSetMock,
  fetchAppLockStateMock,
} = vi.hoisted(() => ({
  apiPostMock: vi.fn(),
  signInWithPopupMock: vi.fn(),
  getIdTokenMock: vi.fn(),
  cookieSetMock: vi.fn(),
  fetchAppLockStateMock: vi.fn(async () => ({ appLockEnabled: false })),
}));

const firebaseAuthMock = {};
const googleProviderMock = { providerId: "google.com" };

vi.mock("../../../../src/utils/api", () => ({
  default: { post: (...args) => apiPostMock(...args) },
}));

// The local firebase bootstrap calls getMessaging at module load, which
// rejects in jsdom — keep the real module out of the graph.
vi.mock("../../../../firebase", () => ({
  get auth() {
    return firebaseAuthMock;
  },
  get googleProvider() {
    return googleProviderMock;
  },
}));

vi.mock("firebase/auth", () => ({
  signInWithPopup: (...args) => signInWithPopupMock(...args),
}));

vi.mock("js-cookie", () => ({
  default: {
    get: vi.fn(),
    set: (...args) => cookieSetMock(...args),
    remove: vi.fn(),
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
import { useHandleGoogleAuth } from "../../../../src/controllers/login/handleGoogleAuth";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
const runAuth = async (hook) => {
  await act(async () => {
    await hook.current.handleGoogleAuth();
  });
};

// ---------------------------------------------------------------------------
// Suite
// ---------------------------------------------------------------------------
describe("useHandleGoogleAuth", () => {
  const setLoading = vi.fn();

  beforeEach(() => {
    vi.resetAllMocks();
    setIdToken();
    apiPostMock.mockResolvedValue({
      status: 200,
      data: { id: "user_123", token: "jwt-token" },
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  // Configures the Firebase popup result and the user's id-token call.
  const setIdToken = () => {
    const user = { getIdToken: getIdTokenMock };
    signInWithPopupMock.mockResolvedValue({ user });
    getIdTokenMock.mockResolvedValue("firebase-id-token");
  };

  describe("successful authentication", () => {
    it("exchanges the token, stores cookies and navigates", async () => {
      const navigate = vi.fn();
      const { result } = renderHook(() =>
        useHandleGoogleAuth(navigate, "/dashboard", setLoading)
      );

      await runAuth(result);

      expect(setLoading.mock.calls[0][0]).toBe(true);
      expect(setLoading.mock.calls.at(-1)[0]).toBe(false);
      expect(signInWithPopupMock).toHaveBeenCalledTimes(1);
      expect(signInWithPopupMock).toHaveBeenCalledWith(
        firebaseAuthMock,
        googleProviderMock
      );
      expect(getIdTokenMock).toHaveBeenCalledTimes(1);
      expect(apiPostMock).toHaveBeenCalledTimes(1);
      expect(apiPostMock).toHaveBeenCalledWith("/user/google-auth", {
        idToken: "firebase-id-token",
      });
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
      expect(toast.success).toHaveBeenCalledWith(
        "Successfully logged in with Google!"
      );
      expect(fetchAppLockStateMock).toHaveBeenCalledTimes(1);
      expect(navigate).toHaveBeenCalledTimes(1);
      expect(navigate).toHaveBeenCalledWith("/dashboard");
    });

    it("skips the id cookie when the server omits a user id", async () => {
      apiPostMock.mockResolvedValue({
        status: 200,
        data: { id: undefined, token: "jwt-token" },
      });

      const navigate = vi.fn();
      const { result } = renderHook(() =>
        useHandleGoogleAuth(navigate, "/dashboard", setLoading)
      );

      await runAuth(result);

      expect(cookieSetMock).toHaveBeenCalledTimes(1);
      expect(cookieSetMock).toHaveBeenCalledWith(
        "authToken",
        "jwt-token",
        expect.objectContaining({ expires: 365 })
      );
      expect(navigate).toHaveBeenCalledWith("/dashboard");
    });

    it("skips the authToken cookie when the server omits a token", async () => {
      apiPostMock.mockResolvedValue({
        status: 200,
        data: { id: "user_123", token: undefined },
      });

      const navigate = vi.fn();
      const { result } = renderHook(() =>
        useHandleGoogleAuth(navigate, "/dashboard", setLoading)
      );

      await runAuth(result);

      expect(cookieSetMock).toHaveBeenCalledTimes(1);
      expect(cookieSetMock).toHaveBeenCalledWith("id", "user_123", {
        expires: 365,
      });
      expect(navigate).toHaveBeenCalledWith("/dashboard");
    });

    it("does nothing when the backend returns a non-200 status", async () => {
      apiPostMock.mockResolvedValue({ status: 401, data: {} });

      const navigate = vi.fn();
      const { result } = renderHook(() =>
        useHandleGoogleAuth(navigate, "/dashboard", setLoading)
      );

      await runAuth(result);

      expect(cookieSetMock).not.toHaveBeenCalled();
      expect(fetchAppLockStateMock).not.toHaveBeenCalled();
      expect(toast.success).not.toHaveBeenCalled();
      expect(navigate).not.toHaveBeenCalled();
      expect(setLoading.mock.calls.at(-1)[0]).toBe(false);
    });
  });

  describe("failed authentication", () => {
    it("shows the server error message when one is provided", async () => {
      setIdToken();
      apiPostMock.mockRejectedValue({
        response: { data: { message: "Google account not linked" } },
      });

      const navigate = vi.fn();
      const { result } = renderHook(() =>
        useHandleGoogleAuth(navigate, "/dashboard", setLoading)
      );

      await runAuth(result);

      expect(toast.error).toHaveBeenCalledWith("Google account not linked");
      expect(cookieSetMock).not.toHaveBeenCalled();
      expect(navigate).not.toHaveBeenCalled();
      expect(setLoading.mock.calls.at(-1)[0]).toBe(false);
    });

    it("falls back to a generic message when the response has none", async () => {
      setIdToken();
      apiPostMock.mockRejectedValue(new Error("network down"));

      const navigate = vi.fn();
      const { result } = renderHook(() =>
        useHandleGoogleAuth(navigate, "/dashboard", setLoading)
      );

      await runAuth(result);

      expect(toast.error).toHaveBeenCalledWith(
        "Google Authentication failed"
      );
      expect(navigate).not.toHaveBeenCalled();
      expect(setLoading.mock.calls.at(-1)[0]).toBe(false);
    });

    it("catches a rejected popup and still resets the loading state", async () => {
      signInWithPopupMock.mockRejectedValue(
        new Error("popup closed by user")
      );

      const navigate = vi.fn();
      const { result } = renderHook(() =>
        useHandleGoogleAuth(navigate, "/dashboard", setLoading)
      );

      await runAuth(result);

      expect(apiPostMock).not.toHaveBeenCalled();
      expect(toast.error).toHaveBeenCalledWith("Google Authentication failed");
      expect(setLoading.mock.calls.at(-1)[0]).toBe(false);
    });
  });

  it("returns a stable handler identity across renders", () => {
    const navigate = vi.fn();
    const { result, rerender } = renderHook(() =>
      useHandleGoogleAuth(navigate, "/dashboard", setLoading)
    );
    const stable = result.current.handleGoogleAuth;
    rerender();

    expect(result.current.handleGoogleAuth).toBe(stable);
  });
});
