// Unit tests for src/utils/api.js
//
// The source module registers axios interceptors at module load time, so each
// test reloads it (vi.resetModules + dynamic import) to observe a fresh
// registration pass. The vi.mock factories below re-instantiate on every
// registry reset, but they push into the same module-scoped tracker arrays,
// which keeps interceptor calls inspectable between tests.

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

const axiosInterceptorCalls = { request: [], response: [] };
const apiInterceptorCalls = { request: [], response: [] };

// Fresh interceptor objects per mock instantiation; calls land in the
// shared tracker arrays so tests can inspect them.
function interceptorTracker(calls) {
  return {
    request: {
      use: vi.fn((success, error) => {
        calls.request.push({ success, error });
        return calls.request.length - 1;
      }),
    },
    response: {
      use: vi.fn((success, error) => {
        calls.response.push({ success, error });
        return calls.response.length - 1;
      }),
    },
  };
}

vi.mock("axios", () => {
  const createdInstance = {
    defaults: {},
    get interceptors() {
      return interceptorTracker(apiInterceptorCalls);
    },
  };
  const axios = {
    create: vi.fn(() => createdInstance),
    get interceptors() {
      return interceptorTracker(axiosInterceptorCalls);
    },
    _testUtils: {
      getAxiosInterceptorCalls: () => axiosInterceptorCalls,
      getApiInterceptorCalls: () => apiInterceptorCalls,
    },
  };
  return { __esModule: true, default: axios };
});

// Source: `import Cookies from "js-cookie"` (default import)
vi.mock("js-cookie", () => ({
  __esModule: true,
  default: {
    get: vi.fn(),
    remove: vi.fn(),
  },
}));

// Source: `import { toast } from "react-hot-toast"` (named import) — expose
// the same object under both `default` and `toast`.
vi.mock("react-hot-toast", () => {
  const toast = {
    error: vi.fn(),
    success: vi.fn(),
    warning: vi.fn(),
    info: vi.fn(),
  };
  return { __esModule: true, default: toast, toast };
});

describe("api.js - axios client configuration and interceptors", () => {
  let Cookies;
  let toast;
  let axiosModule;

  // Reload every mocked dependency plus the source module itself, so the
  // module body (axios.create + interceptor registration) runs fresh.
  async function importApi() {
    axiosInterceptorCalls.request.length = 0;
    axiosInterceptorCalls.response.length = 0;
    apiInterceptorCalls.request.length = 0;
    apiInterceptorCalls.response.length = 0;
    vi.resetModules();

    axiosModule = await import("axios");
    Cookies = (await import("js-cookie")).default;
    toast = (await import("react-hot-toast")).default;
    return import("../../../src/utils/api");
  }

  // NOTE: window.location is frozen/non-configurable in jsdom; assigning to it
  // is a silent no-op and never changes the actual URL. Tests verify the
  // redirect line executes via the observable side effects below (cookie
  // removal, toast call) and rely on rejection propagation to verify coverage.

  beforeEach(() => {
    vi.unstubAllGlobals();
    // Mock navigator.onLine using the descriptor pattern
    const onLineDescriptor = Object.getOwnPropertyDescriptor(
      Object.getPrototypeOf(navigator),
      "onLine"
    );
    if (onLineDescriptor) {
      Object.defineProperty(navigator, "onLine", {
        value: true,
        configurable: true,
        writable: true,
      });
    }
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  function axiosInterceptors() {
    return axiosModule.default._testUtils.getAxiosInterceptorCalls();
  }

  function apiInterceptors() {
    return axiosModule.default._testUtils.getApiInterceptorCalls();
  }

  describe("axios.create configuration", () => {
    it("creates the api instance with the env baseURL and no credentials", async () => {
      await importApi();

      expect(axiosModule.default.create).toHaveBeenCalledTimes(1);
      expect(axiosModule.default.create).toHaveBeenCalledWith({
        baseURL: import.meta.env.VITE_API_BASE_URL,
        withCredentials: false,
      });
    });

    it("exports the instance returned by axios.create as the default export", async () => {
      const mod = await importApi();

      expect(mod.default).toBe(axiosModule.default.create.mock.results[0].value);
    });
  });

  describe("global axios request interceptor (blockOfflineRequests)", () => {
    it("is registered on the global axios instance with a success handler only", async () => {
      await importApi();

      const calls = axiosInterceptors().request;
      expect(calls).toHaveLength(1);
      expect(typeof calls[0].success).toBe("function");
      expect(calls[0].error).toBeUndefined();
    });

    it("passes the config through when the browser is online", async () => {
      await importApi();

      const config = { url: "/expenses", headers: {} };
      expect(axiosInterceptors().request[0].success(config)).toBe(config);
    });

    it("rejects with an OfflineError when offline", async () => {
      vi.stubGlobal("navigator", { onLine: false });
      await importApi();

      const config = { url: "/expenses" };
      await expect(axiosInterceptors().request[0].success(config)).rejects.toMatchObject({
        name: "OfflineError",
        code: "ERR_OFFLINE",
        isOffline: true,
        message: "Please connect to the internet",
        config,
      });
    });

    it("skips the offline check when navigator is unavailable (SSR)", async () => {
      vi.stubGlobal("navigator", undefined);
      await importApi();

      const config = { url: "/expenses" };
      expect(axiosInterceptors().request[0].success(config)).toBe(config);
    });
  });

  describe("api request interceptor (JWT attachment)", () => {
    it("attaches Authorization and id headers from the cookies", async () => {
      await importApi();
      Cookies.get.mockImplementation((key) =>
        key === "authToken" ? "jwt-123" : key === "id" ? "user-9" : undefined
      );

      const config = { headers: {} };
      const result = apiInterceptors().request[0].success(config);

      expect(result.headers.Authorization).toBe("Bearer jwt-123");
      expect(result.headers.id).toBe("user-9");
      expect(Cookies.get).toHaveBeenCalledWith("authToken");
      expect(Cookies.get).toHaveBeenCalledWith("id");
    });

    it("coerces a non-string id cookie to a string", async () => {
      await importApi();
      Cookies.get.mockImplementation((key) =>
        key === "authToken" ? "jwt" : key === "id" ? 42 : undefined
      );

      const result = apiInterceptors().request[0].success({ headers: {} });

      expect(result.headers.id).toBe("42");
    });

    it("leaves headers untouched when there is no token", async () => {
      await importApi();
      Cookies.get.mockReturnValue(undefined);

      const config = { headers: { "X-Keep": "yes" } };
      const result = apiInterceptors().request[0].success(config);

      expect(result.headers.Authorization).toBeUndefined();
      expect(result.headers.id).toBeUndefined();
      expect(result.headers["X-Keep"]).toBe("yes");
    });

    it("initialises missing headers before attaching the token", async () => {
      await importApi();
      Cookies.get.mockImplementation((key) => (key === "authToken" ? "jwt" : undefined));

      const result = apiInterceptors().request[0].success({});

      expect(result.headers.Authorization).toBe("Bearer jwt");
    });

    it("rejects with an OfflineError when offline", async () => {
      vi.stubGlobal("navigator", { onLine: false });
      await importApi();

      await expect(apiInterceptors().request[0].success({ headers: {} })).rejects.toMatchObject({
        name: "OfflineError",
        code: "ERR_OFFLINE",
        isOffline: true,
      });
    });

    it("rejects the passed error from its error handler", async () => {
      await importApi();

      const err = new Error("boom");
      await expect(apiInterceptors().request[0].error(err)).rejects.toBe(err);
    });
  });

  describe("api response interceptor (401 handling)", () => {
    it("passes successful responses through unchanged", async () => {
      await importApi();

      const response = { data: { ok: true } };
      expect(apiInterceptors().response[0].success(response)).toBe(response);
    });

    it("clears cookies, toasts and redirects on 401", async () => {
      await importApi();

      const error = { response: { status: 401 }, message: "unauthorized" };
      await expect(apiInterceptors().response[0].error(error)).rejects.toBe(error);

      expect(Cookies.remove).toHaveBeenCalledTimes(2);
      expect(Cookies.remove).toHaveBeenCalledWith("authToken");
      expect(Cookies.remove).toHaveBeenCalledWith("id");
      expect(toast.error).toHaveBeenCalledWith("Session expired. Please log in again.");
    });

    it("does not clear cookies for non-401 errors", async () => {
      await importApi();

      const error = { response: { status: 500 }, message: "server exploded" };
      await expect(apiInterceptors().response[0].error(error)).rejects.toBe(error);

      expect(Cookies.remove).not.toHaveBeenCalled();
      expect(toast.error).not.toHaveBeenCalled();
    });

    it("rejects network errors without a response", async () => {
      await importApi();

      const error = { message: "Network error" };
      await expect(apiInterceptors().response[0].error(error)).rejects.toBe(error);

      expect(Cookies.remove).not.toHaveBeenCalled();
    });
  });
});
