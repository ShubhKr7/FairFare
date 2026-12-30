// @vitest-environment jsdom
// =============================================================================
// tests/unit/controllers/signup/handleGoogleAuth.test.js
// -----------------------------------------------------------------------------
// Unit tests for useHandleGoogleAuth: the Firebase popup sign-in, the backend
// token exchange, cookie storage and the post-auth redirect.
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
  toastErrorMock,
  toastSuccessMock,
} = vi.hoisted(() => ({
  apiPostMock: vi.fn(),
  signInWithPopupMock: vi.fn(),
  getIdTokenMock: vi.fn(),
  cookieSetMock: vi.fn(),
  toastErrorMock: vi.fn(),
  toastSuccessMock: vi.fn(),
}));

const firebaseAuthMock = {};
const googleProviderMock = { providerId: "google.com" };

vi.mock("../../../../src/utils/api", () => ({
  default: { post: (...args) => apiPostMock(...args), get: vi.fn() },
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

vi.mock("react-hot-toast", () => {
  const toast = Object.assign(vi.fn(), {
    error: (...args) => toastErrorMock(...args),
    success: (...args) => toastSuccessMock(...args),
    loading: vi.fn(),
    dismiss: vi.fn(),
  });
  return { default: toast, toast };
});

// ---------------------------------------------------------------------------
// Imports (after mocks are declared)
// ---------------------------------------------------------------------------
import { useHandleGoogleAuth } from "../../../../src/controllers/signup/handleGoogleAuth";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
const setIdToken = () => {
  const user = { getIdToken: getIdTokenMock };
  signInWithPopupMock.mockResolvedValue({ user });
  getIdTokenMock.mockResolvedValue("firebase-id-token");
};

const runAuth = async (hook) => {
  await act(async () => {
    await hook.current.handleGoogleAuth();
  });
};

// ---------------------------------------------------------------------------
// Suite
// ---------------------------------------------------------------------------
describe("useHandleGoogleAuth (signup)", () => {
  const setLoading = vi.fn();
  let consoleSpy;

  beforeEach(() => {
    consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    apiPostMock.mockReset();
    signInWithPopupMock.mockReset();
    getIdTokenMock.mockReset();
    cookieSetMock.mockReset();
    toastErrorMock.mockReset();
    toastSuccessMock.mockReset();
    setIdToken();
    apiPostMock.mockResolvedValue({
      status: 200,
      data: { id: "user_123", token: "jwt-token" },
    });
  });

  afterEach(() => {
    consoleSpy.mockRestore();
  });

  describe("successful authentication", () => {
    it("exchanges the token, stores cookies and navigates to setup-profile", async () => {
      const navigate = vi.fn();
      const { result } = renderHook(() => useHandleGoogleAuth(navigate, setLoading));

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
      expect(cookieSetMock).toHaveBeenNthCalledWith(1, "id", "user_123", {
        expires: 365,
      });
      expect(cookieSetMock).toHaveBeenNthCalledWith(2, "authToken", "jwt-token", {
        expires: 365,
        secure: true,
        sameSite: "strict",
      });
      expect(toastSuccessMock).toHaveBeenCalledWith(
        "Successfully authenticated with Google!"
      );
      expect(navigate).toHaveBeenCalledTimes(1);
      expect(navigate).toHaveBeenCalledWith("/setup-profile");
    });

    it("skips the id cookie when the server omits a user id", async () => {
      apiPostMock.mockResolvedValueOnce({
        status: 200,
        data: { id: undefined, token: "jwt-token" },
      });
      const navigate = vi.fn();
      const { result } = renderHook(() => useHandleGoogleAuth(navigate, setLoading));

      await runAuth(result);

      expect(cookieSetMock).toHaveBeenCalledTimes(1);
      expect(cookieSetMock).toHaveBeenCalledWith("authToken", "jwt-token", {
        expires: 365,
        secure: true,
        sameSite: "strict",
      });
      expect(navigate).toHaveBeenCalledWith("/setup-profile");
    });

    it("skips the authToken cookie when the server omits a token", async () => {
      apiPostMock.mockResolvedValueOnce({
        status: 200,
        data: { id: "user_123" },
      });
      const navigate = vi.fn();
      const { result } = renderHook(() => useHandleGoogleAuth(navigate, setLoading));

      await runAuth(result);

      expect(cookieSetMock).toHaveBeenCalledTimes(1);
      expect(cookieSetMock).toHaveBeenCalledWith("id", "user_123", {
        expires: 365,
      });
      expect(navigate).toHaveBeenCalledWith("/setup-profile");
    });

    it("does nothing when the backend returns a non-200 status", async () => {
      apiPostMock.mockResolvedValueOnce({ status: 401, data: {} });
      const navigate = vi.fn();
      const { result } = renderHook(() => useHandleGoogleAuth(navigate, setLoading));

      await runAuth(result);

      expect(cookieSetMock).not.toHaveBeenCalled();
      expect(toastSuccessMock).not.toHaveBeenCalled();
      expect(navigate).not.toHaveBeenCalled();
      expect(setLoading.mock.calls.at(-1)[0]).toBe(false);
    });
  });

  describe("failed authentication", () => {
    it("shows the server error message when one is provided", async () => {
      setIdToken();
      apiPostMock.mockRejectedValueOnce({
        response: { data: { message: "Account already exists" } },
      });

      const navigate = vi.fn();
      const { result } = renderHook(() => useHandleGoogleAuth(navigate, setLoading));

      await runAuth(result);

      expect(toastErrorMock).toHaveBeenCalledWith("Account already exists");
      expect(cookieSetMock).not.toHaveBeenCalled();
      expect(navigate).not.toHaveBeenCalled();
      expect(setLoading.mock.calls.at(-1)[0]).toBe(false);
    });

    it("falls back to a generic message when the response has none", async () => {
      setIdToken();
      apiPostMock.mockRejectedValueOnce(new Error("network down"));

      const navigate = vi.fn();
      const { result } = renderHook(() => useHandleGoogleAuth(navigate, setLoading));

      await runAuth(result);

      expect(toastErrorMock).toHaveBeenCalledWith(
        "Google Authentication failed"
      );
      expect(navigate).not.toHaveBeenCalled();
      expect(setLoading.mock.calls.at(-1)[0]).toBe(false);
    });

    it("catches a rejected popup and still resets the loading state", async () => {
      signInWithPopupMock.mockRejectedValueOnce(
        new Error("popup closed by user")
      );

      const navigate = vi.fn();
      const { result } = renderHook(() => useHandleGoogleAuth(navigate, setLoading));

      await runAuth(result);

      expect(apiPostMock).not.toHaveBeenCalled();
      expect(toastErrorMock).toHaveBeenCalledWith(
        "Google Authentication failed"
      );
      expect(setLoading.mock.calls.at(-1)[0]).toBe(false);
    });
  });

  it("returns a stable handler identity across renders", () => {
    const navigate = vi.fn();
    const { result, rerender } = renderHook(() =>
      useHandleGoogleAuth(navigate, setLoading)
    );
    const stable = result.current.handleGoogleAuth;
    rerender();

    expect(result.current.handleGoogleAuth).toBe(stable);
  });
});
