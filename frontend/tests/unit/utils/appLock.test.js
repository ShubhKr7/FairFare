// =============================================================================
// tests/unit/utils/appLock.test.js
// -----------------------------------------------------------------------------
// UNIT tests for src/utils/appLock.js — the WebAuthn "fingerprint" app lock.
//
// The test env is Node (no jsdom), so we stub the browser globals the module
// touches: localStorage and the WebAuthn navigator.credentials surface.
// js-cookie and ./api are mocked at the module boundary. atob/btoa and
// crypto.getRandomValues exist natively in Node, so bufferToBase64Url /
// base64UrlToBuffer exercise the real code paths.
// =============================================================================

import { describe, it, expect, vi, beforeEach, afterAll } from "vitest";

// ── Module mocks ────────────────────────────────────────────────────────────

const cookies = {};
vi.mock("js-cookie", () => ({
  default: {
    get: (key) => (key in cookies ? cookies[key] : undefined),
    set: vi.fn(),
    remove: vi.fn(),
  },
}));

const api = {
  get: vi.fn(),
  patch: vi.fn(),
};
vi.mock("../../../src/utils/api", () => ({ default: api }));

// ── Browser-global shims ────────────────────────────────────────────────────

const backing = new Map();
// One object that serves both as the localStorage stub and as a convenience
// accessor for test bodies (has/get/set/clear mirror Map; get/set/remove
// mirror the Storage API).
const storage = {
  has: (k) => backing.has(k),
  get: (k) => (backing.has(k) ? backing.get(k) : null),
  set: (k, v) => backing.set(k, String(v)),
  clear: () => backing.clear(),
  getItem: (k) => (backing.has(k) ? backing.get(k) : null),
  setItem: (k, v) => backing.set(k, String(v)),
  removeItem: (k) => backing.delete(k),
};

function stubLocalStorage() {
  vi.stubGlobal("localStorage", storage);
}

// Drop ALL browser stubs (e.g. after a navigator stub) but keep localStorage,
// since every test body relies on it.
function unstubBrowser() {
  vi.unstubAllGlobals();
  stubLocalStorage();
}

// A localStorage stub whose getItem throws — either for every key
// (throwFor = null) or only for one key — to exercise the catch paths that
// guard against a blocked/SecurityError-thrown Storage API.
function stubThrowingLocalStorage(throwFor) {
  vi.stubGlobal("localStorage", {
    getItem: (k) => {
      if (throwFor == null || throwFor === k) throw new Error("SecurityError");
      return backing.has(k) ? backing.get(k) : null;
    },
    setItem: (k, v) => backing.set(k, String(v)),
    removeItem: (k) => backing.delete(k),
  });
}

function setCookies(obj) {
  for (const k of Object.keys(cookies)) delete cookies[k];
  Object.assign(cookies, obj);
}

const {
  ENABLED_KEY,
  CREDENTIAL_KEY,
  TIMEOUT_KEY,
  LAST_ACTIVE_KEY,
  MIN_LOCK_TIMEOUT,
  DEFAULT_LOCK_TIMEOUT,
  isAppLockEnabled,
  isAppLockEnabledSync,
  getLockTimeout,
  getLockTimeoutSync,
  setLockTimeout,
  updateLastActive,
  syncLastActiveToBackend,
  getLastActive,
  shouldLockNow,
  shouldLockNowSync,
  isAppLockSupported,
  registerAppLock,
  verifyAppLock,
  disableAppLock,
  fetchAppLockState,
  refreshAppLockState,
  clearAppLock,
} = await import("../../../src/utils/appLock");

beforeEach(() => {
  backing.clear();
  setCookies({});
  vi.clearAllMocks();
  unstubBrowser(); // fresh navigator (native Node one) + localStorage stub
});

afterAll(() => {
  vi.unstubAllGlobals();
});

// =============================================================================
//  CONSTANTS
// =============================================================================

describe("constants", () => {
  it("exposes the storage keys", () => {
    expect(ENABLED_KEY).toBe("fairfare-applock-enabled");
    expect(CREDENTIAL_KEY).toBe("fairfare-applock-credential");
    expect(TIMEOUT_KEY).toBe("fairfare-applock-timeout");
    expect(LAST_ACTIVE_KEY).toBe("fairfare-applock-last-active");
  });

  it("enforces a 10s minimum and 60s default timeout", () => {
    expect(MIN_LOCK_TIMEOUT).toBe(10);
    expect(DEFAULT_LOCK_TIMEOUT).toBe(60);
  });
});

// =============================================================================
//  isAppLockEnabled (async — backend with localStorage fallback)
// =============================================================================

describe("isAppLockEnabled", () => {
  it("returns the backend value when the API succeeds", async () => {
    api.get.mockResolvedValue({ data: { appLockEnabled: true } });
    await expect(isAppLockEnabled()).resolves.toBe(true);
    expect(api.get).toHaveBeenCalledWith("/user/app-lock-status");
  });

  it("coerces a missing appLockEnabled to false", async () => {
    api.get.mockResolvedValue({ data: {} });
    await expect(isAppLockEnabled()).resolves.toBe(false);
  });

  it("falls back to localStorage when the API fails", async () => {
    api.get.mockRejectedValue(new Error("network down"));
    storage.setItem(ENABLED_KEY, "1");
    await expect(isAppLockEnabled()).resolves.toBe(true);
  });

  it("falls back to localStorage === '1' only", async () => {
    api.get.mockRejectedValue(new Error("network down"));
    storage.setItem(ENABLED_KEY, "0");
    await expect(isAppLockEnabled()).resolves.toBe(false);
  });

  it("returns false when both API and localStorage are empty", async () => {
    api.get.mockRejectedValue(new Error("network down"));
    await expect(isAppLockEnabled()).resolves.toBe(false);
  });

  it("returns false when both the API and a throwing localStorage fail", async () => {
    api.get.mockRejectedValue(new Error("network down"));
    stubThrowingLocalStorage();
    await expect(isAppLockEnabled()).resolves.toBe(false);
    unstubBrowser();
  });
});

// =============================================================================
//  getLockTimeout (async — backend with localStorage fallback)
// =============================================================================

describe("getLockTimeout", () => {
  it("returns the backend timeout", async () => {
    api.get.mockResolvedValue({ data: { appLockTimeout: 120 } });
    await expect(getLockTimeout()).resolves.toBe(120);
  });

  it("defaults to 60 when the backend sends no timeout", async () => {
    api.get.mockResolvedValue({ data: {} });
    await expect(getLockTimeout()).resolves.toBe(DEFAULT_LOCK_TIMEOUT);
  });

  it("falls back to the localStorage value when the API fails", async () => {
    api.get.mockRejectedValue(new Error("nope"));
    storage.setItem(TIMEOUT_KEY, "300");
    await expect(getLockTimeout()).resolves.toBe(300);
  });

  it("clamps a localStorage value below the 10s minimum to the minimum", async () => {
    api.get.mockRejectedValue(new Error("nope"));
    storage.setItem(TIMEOUT_KEY, "3");
    await expect(getLockTimeout()).resolves.toBe(MIN_LOCK_TIMEOUT);
  });

  it("clamps an invalid localStorage value to the minimum", async () => {
    api.get.mockRejectedValue(new Error("nope"));
    storage.setItem(TIMEOUT_KEY, "abc");
    await expect(getLockTimeout()).resolves.toBe(MIN_LOCK_TIMEOUT);
  });

  it("defaults when localStorage is empty", async () => {
    api.get.mockRejectedValue(new Error("nope"));
    await expect(getLockTimeout()).resolves.toBe(DEFAULT_LOCK_TIMEOUT);
  });

  it("returns the default when both the API and a throwing localStorage fail", async () => {
    api.get.mockRejectedValue(new Error("nope"));
    stubThrowingLocalStorage();
    await expect(getLockTimeout()).resolves.toBe(DEFAULT_LOCK_TIMEOUT);
    unstubBrowser();
  });
});

// =============================================================================
//  setLockTimeout (validate → localStorage → PATCH backend)
// =============================================================================

describe("setLockTimeout", () => {
  it("rejects values below the 10s minimum (no write, no request)", async () => {
    api.patch.mockResolvedValue({});
    await setLockTimeout(5);
    expect(storage.has(TIMEOUT_KEY)).toBe(false);
    expect(api.patch).not.toHaveBeenCalled();
  });

  it("rejects non-finite values", async () => {
    api.patch.mockResolvedValue({});
    await setLockTimeout(Number.NaN);
    expect(api.patch).not.toHaveBeenCalled();
  });

  it("writes localStorage and PATCHes the backend on a valid value", async () => {
    api.patch.mockResolvedValue({});
    await setLockTimeout(45);
    expect(storage.get(TIMEOUT_KEY)).toBe("45");
    expect(api.patch).toHaveBeenCalledWith("/user/app-lock", { timeout: 45 });
  });

  it("still writes localStorage if the backend PATCH fails", async () => {
    api.patch.mockRejectedValue(new Error("500"));
    await setLockTimeout(90);
    expect(storage.get(TIMEOUT_KEY)).toBe("90");
  });

  it("coerces a numeric string to a number before syncing", async () => {
    api.patch.mockResolvedValue({});
    await setLockTimeout("120");
    expect(api.patch).toHaveBeenCalledWith("/user/app-lock", { timeout: 120 });
  });

  it("still PATCHes the backend if the localStorage write throws", async () => {
    api.patch.mockResolvedValue({});
    vi.stubGlobal("localStorage", {
      getItem: storage.getItem,
      setItem: () => {
        throw new Error("SecurityError");
      },
      removeItem: storage.removeItem,
    });
    await setLockTimeout(45);
    expect(api.patch).toHaveBeenCalledWith("/user/app-lock", { timeout: 45 });
    unstubBrowser();
  });
});

// =============================================================================
//  updateLastActive (localStorage always; backend only when authenticated)
// =============================================================================

describe("updateLastActive", () => {
  it("writes the timestamp to localStorage", async () => {
    await updateLastActive();
    expect(storage.has(LAST_ACTIVE_KEY)).toBe(true);
  });

  it("skips the backend PATCH when not authenticated", async () => {
    api.patch.mockResolvedValue({});
    await updateLastActive();
    expect(api.patch).not.toHaveBeenCalled();
  });

  it("PATCHes the backend with a Date when authenticated", async () => {
    api.patch.mockResolvedValue({});
    setCookies({ id: "abc", authToken: "tok" });
    await updateLastActive();
    expect(api.patch).toHaveBeenCalledWith(
      "/user/app-lock",
      expect.objectContaining({ lastActive: expect.any(Date) })
    );
  });

  it("writes localStorage even if the backend PATCH throws", async () => {
    api.patch.mockRejectedValue(new Error("500"));
    setCookies({ id: "abc", authToken: "tok" });
    await updateLastActive();
    expect(storage.has(LAST_ACTIVE_KEY)).toBe(true);
  });

  it("still PATCHes the backend if the localStorage write throws", async () => {
    api.patch.mockResolvedValue({});
    setCookies({ id: "abc", authToken: "tok" });
    vi.stubGlobal("localStorage", {
      getItem: storage.getItem,
      setItem: () => {
        throw new Error("SecurityError");
      },
      removeItem: storage.removeItem,
    });
    await updateLastActive();
    expect(api.patch).toHaveBeenCalledTimes(1);
    unstubBrowser();
  });
});

// =============================================================================
//  syncLastActiveToBackend (backward compat: push localStorage → backend)
// =============================================================================

describe("syncLastActiveToBackend", () => {
  it("PATCHes an epoch-millisecond value from localStorage", async () => {
    api.patch.mockResolvedValue({});
    storage.setItem(LAST_ACTIVE_KEY, String(Date.now() - 5000));
    await syncLastActiveToBackend();
    expect(api.patch).toHaveBeenCalledWith(
      "/user/app-lock",
      expect.objectContaining({ lastActive: expect.any(Date) })
    );
  });

  it("PATCHes an ISO date string from localStorage", async () => {
    api.patch.mockResolvedValue({});
    storage.setItem(LAST_ACTIVE_KEY, new Date(Date.now() - 5000).toISOString());
    await syncLastActiveToBackend();
    expect(api.patch).toHaveBeenCalledTimes(1);
  });

  it("does nothing when localStorage is empty", async () => {
    api.patch.mockResolvedValue({});
    await syncLastActiveToBackend();
    expect(api.patch).not.toHaveBeenCalled();
  });

  it("does not PATCH a future timestamp", async () => {
    api.patch.mockResolvedValue({});
    storage.setItem(LAST_ACTIVE_KEY, String(Date.now() + 10 * 60 * 1000));
    await syncLastActiveToBackend();
    expect(api.patch).not.toHaveBeenCalled();
  });

  it("does nothing on an unparseable value", async () => {
    api.patch.mockResolvedValue({});
    storage.setItem(LAST_ACTIVE_KEY, "garbage");
    await syncLastActiveToBackend();
    expect(api.patch).not.toHaveBeenCalled();
  });
});

// =============================================================================
//  getLastActive (sync — localStorage only)
// =============================================================================

describe("getLastActive", () => {
  it("returns null when nothing is stored", () => {
    expect(getLastActive()).toBeNull();
  });

  it("parses an epoch-millisecond string", () => {
    const ts = Date.now() - 1000;
    storage.setItem(LAST_ACTIVE_KEY, String(ts));
    expect(getLastActive()).toBe(ts);
  });

  it("parses an ISO date string", () => {
    const ts = new Date(Date.now() - 1000).getTime();
    storage.setItem(LAST_ACTIVE_KEY, new Date(ts).toISOString());
    expect(getLastActive()).toBe(ts);
  });

  it("returns null for an unparseable value", () => {
    storage.setItem(LAST_ACTIVE_KEY, "not-a-date");
    expect(getLastActive()).toBeNull();
  });

  it("returns null for a future timestamp", () => {
    storage.setItem(LAST_ACTIVE_KEY, String(Date.now() + 60_000));
    expect(getLastActive()).toBeNull();
  });

  it("returns null for a zero timestamp", () => {
    storage.setItem(LAST_ACTIVE_KEY, "0");
    expect(getLastActive()).toBeNull();
  });

  it("returns null when reading localStorage throws", () => {
    stubThrowingLocalStorage(LAST_ACTIVE_KEY);
    expect(getLastActive()).toBeNull();
    unstubBrowser();
  });
});

// =============================================================================
//  isAppLockEnabledSync / getLockTimeoutSync
// =============================================================================

describe("isAppLockEnabledSync", () => {
  it("is true only when the enabled flag is exactly '1'", () => {
    expect(isAppLockEnabledSync()).toBe(false);
    storage.setItem(ENABLED_KEY, "0");
    expect(isAppLockEnabledSync()).toBe(false);
    storage.setItem(ENABLED_KEY, "1");
    expect(isAppLockEnabledSync()).toBe(true);
  });

  it("is false when reading localStorage throws", () => {
    stubThrowingLocalStorage(ENABLED_KEY);
    expect(isAppLockEnabledSync()).toBe(false);
    unstubBrowser();
  });
});

describe("getLockTimeoutSync", () => {
  it("defaults to 60 when nothing is stored", () => {
    expect(getLockTimeoutSync()).toBe(DEFAULT_LOCK_TIMEOUT);
  });

  it("returns the stored value when valid", () => {
    storage.setItem(TIMEOUT_KEY, "30");
    expect(getLockTimeoutSync()).toBe(30);
  });

  it("clamps sub-minimum values to MIN_LOCK_TIMEOUT", () => {
    storage.setItem(TIMEOUT_KEY, "4");
    expect(getLockTimeoutSync()).toBe(MIN_LOCK_TIMEOUT);
  });

  it("returns the minimum for non-numeric values", () => {
    storage.setItem(TIMEOUT_KEY, "xyz");
    expect(getLockTimeoutSync()).toBe(MIN_LOCK_TIMEOUT);
  });

  it("returns the default when reading localStorage throws", () => {
    stubThrowingLocalStorage(TIMEOUT_KEY);
    expect(getLockTimeoutSync()).toBe(DEFAULT_LOCK_TIMEOUT);
    unstubBrowser();
  });
});

// =============================================================================
//  shouldLockNowSync / shouldLockNow (idle-window check)
// =============================================================================

describe("shouldLockNowSync", () => {
  it("is false when app lock is not enabled", () => {
    setCookies({ id: "u", authToken: "t" });
    expect(shouldLockNowSync()).toBe(false);
  });

  it("is false when the user is not authenticated", () => {
    storage.setItem(ENABLED_KEY, "1");
    expect(shouldLockNowSync()).toBe(false);
  });

  it("locks when the idle window has elapsed", () => {
    storage.setItem(ENABLED_KEY, "1");
    storage.setItem(TIMEOUT_KEY, "10"); // 10s
    storage.setItem(LAST_ACTIVE_KEY, String(Date.now() - 15_000)); // idle 15s
    setCookies({ id: "u" });
    expect(shouldLockNowSync()).toBe(true);
  });

  it("stays unlocked while still inside the idle window", () => {
    storage.setItem(ENABLED_KEY, "1");
    storage.setItem(TIMEOUT_KEY, "60"); // 60s
    storage.setItem(LAST_ACTIVE_KEY, String(Date.now() - 5_000)); // idle 5s
    setCookies({ id: "u" });
    expect(shouldLockNowSync()).toBe(false);
  });

  it("handles ISO-string lastActive values", () => {
    storage.setItem(ENABLED_KEY, "1");
    storage.setItem(TIMEOUT_KEY, "10");
    storage.setItem(LAST_ACTIVE_KEY, new Date(Date.now() - 60_000).toISOString());
    setCookies({ id: "u" });
    expect(shouldLockNowSync()).toBe(true);
  });

  it("resets the timestamp and stays unlocked when lastActive is missing", () => {
    storage.setItem(ENABLED_KEY, "1");
    setCookies({ id: "u", authToken: "t" });
    api.patch.mockResolvedValue({});
    expect(shouldLockNowSync()).toBe(false);
    // A new lastActive should have been recorded
    expect(storage.has(LAST_ACTIVE_KEY)).toBe(true);
  });

  it("resets the timestamp and stays unlocked when lastActive is an unparseable date", () => {
    storage.setItem(ENABLED_KEY, "1");
    storage.setItem(TIMEOUT_KEY, "10");
    storage.setItem(LAST_ACTIVE_KEY, "not-a-date-string");
    setCookies({ id: "u", authToken: "t" });
    api.patch.mockResolvedValue({});
    expect(shouldLockNowSync()).toBe(false);
    expect(storage.has(LAST_ACTIVE_KEY)).toBe(true);
  });

  it("resets and returns false when lastActive is a very old (but valid) date", () => {
    storage.setItem(ENABLED_KEY, "1");
    storage.setItem(TIMEOUT_KEY, "10");
    storage.setItem(LAST_ACTIVE_KEY, new Date(Date.now() - 3600000).toISOString());
    setCookies({ id: "u", authToken: "t" });
    api.patch.mockResolvedValue({});
    expect(shouldLockNowSync()).toBe(true);
  });

  it("handles lastActive as a raw number string", () => {
    storage.setItem(ENABLED_KEY, "1");
    storage.setItem(TIMEOUT_KEY, "10");
    storage.setItem(LAST_ACTIVE_KEY, String(Date.now() - 5000));
    setCookies({ id: "u", authToken: "t" });
    expect(shouldLockNowSync()).toBe(false);
  });

  it("handles the case where updateLastActive throws during recovery", () => {
    storage.setItem(ENABLED_KEY, "1");
    storage.setItem(LAST_ACTIVE_KEY, "0");
    setCookies({ id: "u", authToken: "t" });
    vi.stubGlobal("localStorage", {
      ...storage,
      setItem: () => { throw new Error("SecurityError"); }
    });
    expect(shouldLockNowSync()).toBe(false);
    unstubBrowser();
  });

  it("returns false and catches if reading storage throws inside shouldLockNowSync", () => {
    storage.setItem(ENABLED_KEY, "1");
    setCookies({ id: "u", authToken: "t" });
    stubThrowingLocalStorage(TIMEOUT_KEY);
    expect(shouldLockNowSync()).toBe(false);
    unstubBrowser();
  });

  it("catches and returns false when reading the lastActive key itself throws", () => {
    storage.setItem(ENABLED_KEY, "1");
    setCookies({ id: "u", authToken: "t" });
    stubThrowingLocalStorage(LAST_ACTIVE_KEY);
    expect(shouldLockNowSync()).toBe(false);
    unstubBrowser();
  });
});

describe("shouldLockNow (async)", () => {
  it("is false when the backend reports app lock disabled", async () => {
    api.get.mockResolvedValue({ data: { appLockEnabled: false } });
    await expect(shouldLockNow()).resolves.toBe(false);
  });

  it("is false when not authenticated", async () => {
    api.get.mockResolvedValue({ data: { appLockEnabled: true, appLockTimeout: 10 } });
    await expect(shouldLockNow()).resolves.toBe(false);
  });

  it("locks when idle past the backend timeout", async () => {
    api.get.mockResolvedValue({ data: { appLockEnabled: true, appLockTimeout: 10 } });
    setCookies({ id: "u", authToken: "t" });
    storage.setItem(TIMEOUT_KEY, "10");
    storage.setItem(LAST_ACTIVE_KEY, String(Date.now() - 30_000));
    await expect(shouldLockNow()).resolves.toBe(true);
  });

  it("locks on an ISO-string lastActive as well", async () => {
    api.get.mockResolvedValue({ data: { appLockEnabled: true, appLockTimeout: 10 } });
    setCookies({ id: "u", authToken: "t" });
    storage.setItem(TIMEOUT_KEY, "10");
    storage.setItem(LAST_ACTIVE_KEY, new Date(Date.now() - 30_000).toISOString());
    await expect(shouldLockNow()).resolves.toBe(true);
  });

  it("stays unlocked inside the backend timeout window", async () => {
    api.get.mockResolvedValue({ data: { appLockEnabled: true, appLockTimeout: 60 } });
    setCookies({ id: "u", authToken: "t" });
    storage.setItem(TIMEOUT_KEY, "60");
    storage.setItem(LAST_ACTIVE_KEY, String(Date.now() - 5_000));
    await expect(shouldLockNow()).resolves.toBe(false);
  });

  it("resets the timestamp and stays unlocked when lastActive is missing", async () => {
    api.get.mockResolvedValue({ data: { appLockEnabled: true, appLockTimeout: 10 } });
    setCookies({ id: "u", authToken: "t" });
    storage.setItem(TIMEOUT_KEY, "10");
    await expect(shouldLockNow()).resolves.toBe(false);
    expect(storage.has(LAST_ACTIVE_KEY)).toBe(true);
  });

  it("resets the timestamp and stays unlocked when lastActive is an unparseable date", async () => {
    api.get.mockResolvedValue({ data: { appLockEnabled: true, appLockTimeout: 10 } });
    setCookies({ id: "u", authToken: "t" });
    storage.setItem(TIMEOUT_KEY, "10");
    storage.setItem(LAST_ACTIVE_KEY, "garbage-not-a-date");
    await expect(shouldLockNow()).resolves.toBe(false);
    expect(storage.has(LAST_ACTIVE_KEY)).toBe(true);
  });

  it("resets the timestamp and stays unlocked when lastActive is zero or future", async () => {
    api.get.mockResolvedValue({ data: { appLockEnabled: true, appLockTimeout: 10 } });
    setCookies({ id: "u", authToken: "t" });
    storage.setItem(TIMEOUT_KEY, "10");
    storage.setItem(LAST_ACTIVE_KEY, "0");
    await expect(shouldLockNow()).resolves.toBe(false);
    storage.setItem(LAST_ACTIVE_KEY, String(Date.now() + 30_000));
    await expect(shouldLockNow()).resolves.toBe(false);
  });

  it("catches and returns false when reading localStorage throws", async () => {
    api.get.mockResolvedValue({ data: { appLockEnabled: true, appLockTimeout: 10 } });
    setCookies({ id: "u", authToken: "t" });
    stubThrowingLocalStorage(LAST_ACTIVE_KEY);
    await expect(shouldLockNow()).resolves.toBe(false);
    unstubBrowser();
  });
});

// =============================================================================
//  isAppLockSupported (WebAuthn feature detection)
// =============================================================================

describe("isAppLockSupported", () => {
  it("is false when window is not available (SSR / non-browser)", async () => {
    await expect(isAppLockSupported()).resolves.toBe(false);
  });

  it("is false when PublicKeyCredential is missing from window", async () => {
    vi.stubGlobal("window", {});
    await expect(isAppLockSupported()).resolves.toBe(false);
    unstubBrowser();
  });

  it("reports availability via isUserVerifyingPlatformAuthenticatorAvailable", async () => {
    vi.stubGlobal("window", {
      PublicKeyCredential: {
        isUserVerifyingPlatformAuthenticatorAvailable: async () => false,
      },
    });
    vi.stubGlobal("navigator", { credentials: {} });
    await expect(isAppLockSupported()).resolves.toBe(false);
    unstubBrowser();
  });

  it("returns true when a platform authenticator is available", async () => {
    vi.stubGlobal("window", {
      PublicKeyCredential: {
        isUserVerifyingPlatformAuthenticatorAvailable: async () => true,
      },
    });
    vi.stubGlobal("navigator", { credentials: {} });
    await expect(isAppLockSupported()).resolves.toBe(true);
    unstubBrowser();
  });

  it("returns true when isUserVerifyingPlatformAuthenticatorAvailable is not a function", async () => {
    vi.stubGlobal("window", {
      PublicKeyCredential: {},
    });
    vi.stubGlobal("navigator", { credentials: {} });
    await expect(isAppLockSupported()).resolves.toBe(true);
    unstubBrowser();
  });

  it("swallows an error from the availability probe", async () => {
    vi.stubGlobal("window", {
      PublicKeyCredential: {
        isUserVerifyingPlatformAuthenticatorAvailable: async () => {
          throw new Error("NotSupportedError");
        },
      },
    });
    vi.stubGlobal("navigator", { credentials: {} });
    await expect(isAppLockSupported()).resolves.toBe(false);
    unstubBrowser();
  });

  it("returns false if window.PublicKeyCredential does not exist", async () => {
      vi.stubGlobal("window", {});
      vi.stubGlobal("navigator", { credentials: {} });
      await expect(isAppLockSupported()).resolves.toBe(false);
      unstubBrowser();
  });
});

// =============================================================================
//  registerAppLock (enrollment)
// =============================================================================

describe("registerAppLock", () => {
  it("enrolls, saves the credential, and returns true", async () => {
    api.patch.mockResolvedValue({});
    setCookies({ id: "u", authToken: "t" });
    const rawId = new Uint8Array([1, 2, 3, 4]);
    vi.stubGlobal("navigator", {
      credentials: {
        create: async () => ({ rawId }),
        get: vi.fn(),
      },
    });
    await expect(registerAppLock()).resolves.toBe(true);
    unstubBrowser();

    expect(storage.get(CREDENTIAL_KEY)).toBe(Buffer.from(rawId).toString("base64"));
    expect(storage.get(ENABLED_KEY)).toBe("1");
    expect(storage.get(TIMEOUT_KEY)).toBe(String(DEFAULT_LOCK_TIMEOUT));
    expect(storage.has(LAST_ACTIVE_KEY)).toBe(true);
    expect(api.patch).toHaveBeenCalledWith(
      "/user/app-lock",
      expect.objectContaining({ enabled: true, timeout: DEFAULT_LOCK_TIMEOUT })
    );
  });

  it("still saves to localStorage if the backend PATCH fails and response data is absent", async () => {
    api.patch.mockRejectedValue(new Error("500"));
    setCookies({ id: "u", authToken: "t" });
    const rawId = new Uint8Array([1, 1, 1]);
    vi.stubGlobal("navigator", {
      credentials: {
        create: async () => ({ rawId }),
        get: vi.fn(),
      },
    });
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    await expect(registerAppLock()).resolves.toBe(true);
    unstubBrowser();
    spy.mockRestore();
  });

  it("logs the backend response payload when the PATCH rejects with one", async () => {
    api.patch.mockRejectedValue(Object.assign(new Error("500"), {
      response: { data: { code: "LOCK_LIMIT" } },
    }));
    setCookies({ id: "u", authToken: "t" });
    const rawId = new Uint8Array([2, 2, 2]);
    vi.stubGlobal("navigator", {
      credentials: {
        create: async () => ({ rawId }),
        get: vi.fn(),
      },
    });
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    await expect(registerAppLock()).resolves.toBe(true);
    unstubBrowser();
    expect(spy).toHaveBeenCalledWith("Backend response:", expect.objectContaining({ code: "LOCK_LIMIT" }));
    vi.restoreAllMocks();
  });

  it("propagates a WebAuthn user-cancellation error", async () => {
    const cancel = Object.assign(new Error("NotAllowedError"), {
      code: 5,
      name: "NotAllowedError",
    });
    vi.stubGlobal("navigator", {
      credentials: {
        create: async () => {
          throw cancel;
        },
        get: vi.fn(),
      },
    });
    await expect(registerAppLock()).rejects.toBe(cancel);
    unstubBrowser();

    expect(storage.has(ENABLED_KEY)).toBe(false);
    expect(api.patch).not.toHaveBeenCalled();
  });

  it("sends a 32-byte challenge and the expected WebAuthn options", async () => {
    api.patch.mockResolvedValue({});
    let seen;
    vi.stubGlobal("navigator", {
      credentials: {
        create: async (opts) => {
          seen = opts.publicKey;
          return { rawId: new Uint8Array([0]) };
        },
        get: vi.fn(),
      },
    });
    await registerAppLock();
    unstubBrowser();

    expect(seen.challenge).toBeInstanceOf(Uint8Array);
    expect(seen.challenge.length).toBe(32);
    expect(seen.rp.name).toBe("FairFare");
    expect(seen.pubKeyCredParams).toEqual([{ type: "public-key", alg: -7 }]);
    expect(seen.authenticatorSelection.authenticatorAttachment).toBe("platform");
    expect(seen.authenticatorSelection.userVerification).toBe("required");
    expect(seen.timeout).toBe(60000);
  });
});

// =============================================================================
//  verifyAppLock (assertion)
// =============================================================================

describe("verifyAppLock", () => {
  it("returns false when no credential is stored anywhere", async () => {
    api.get.mockRejectedValue(new Error("401"));
    await expect(verifyAppLock()).resolves.toBe(false);
    expect(api.get).toHaveBeenCalledWith("/user/app-lock-status");
  });

  it("restores the credential from the backend when localStorage is empty", async () => {
    api.get.mockResolvedValue({ data: { appLockCredentialId: "AQ==" } });
    vi.stubGlobal("navigator", {
      credentials: {
        create: vi.fn(),
        get: async () => ({ rawId: new Uint8Array() }),
      },
    });
    await expect(verifyAppLock()).resolves.toBe(true);
    unstubBrowser();
    expect(storage.get(CREDENTIAL_KEY)).toBe("AQ==");
  });

  it("catches when reading localStorage throws in verifyAppLock", async () => {
    stubThrowingLocalStorage(CREDENTIAL_KEY);
    api.get.mockRejectedValue(new Error("401"));
    await expect(verifyAppLock()).resolves.toBe(false);
    unstubBrowser();
  });

  it("returns false when the backend credential is null (nothing to assert)", async () => {
    api.get.mockResolvedValue({ data: { appLockCredentialId: null } });
    vi.stubGlobal("navigator", {
      credentials: {
        create: vi.fn(),
        get: vi.fn(),
      },
    });
    await expect(verifyAppLock()).resolves.toBe(false);
    unstubBrowser();
  });

  it("returns true when the browser asserts the credential", async () => {
    storage.setItem(CREDENTIAL_KEY, "AQAB");
    vi.stubGlobal("navigator", {
      credentials: {
        create: vi.fn(),
        get: async () => ({ rawId: new Uint8Array() }),
      },
    });
    await expect(verifyAppLock()).resolves.toBe(true);
    unstubBrowser();
  });

  it("returns false when the assertion returns null (user cancelled)", async () => {
    storage.setItem(CREDENTIAL_KEY, "AQAB");
    vi.stubGlobal("navigator", {
      credentials: {
        create: vi.fn(),
        get: async () => null,
      },
    });
    await expect(verifyAppLock()).resolves.toBe(false);
    unstubBrowser();
  });

  it("propagates a WebAuthn prompt error (caller shows the retry message)", async () => {
    storage.setItem(CREDENTIAL_KEY, "AQAB");
    vi.stubGlobal("navigator", {
      credentials: {
        create: vi.fn(),
        get: async () => {
          throw new Error("NotAvailableError");
        },
      },
    });
    await expect(verifyAppLock()).rejects.toThrow("NotAvailableError");
    unstubBrowser();
  });
});

// =============================================================================
//  disableAppLock
// =============================================================================

describe("disableAppLock", () => {
  it("PATCHes the backend to disable and clears local state", async () => {
    api.patch.mockResolvedValue({});
    storage.setItem(ENABLED_KEY, "1");
    storage.setItem(CREDENTIAL_KEY, "AQAB");
    storage.setItem(TIMEOUT_KEY, "120");
    storage.setItem(LAST_ACTIVE_KEY, "123");

    await disableAppLock();

    expect(api.patch).toHaveBeenCalledWith(
      "/user/app-lock",
      expect.objectContaining({
        enabled: false,
        credentialId: null,
        timeout: DEFAULT_LOCK_TIMEOUT,
      })
    );
    expect(storage.has(ENABLED_KEY)).toBe(false);
    expect(storage.has(CREDENTIAL_KEY)).toBe(false);
    expect(storage.has(TIMEOUT_KEY)).toBe(false);
    expect(storage.has(LAST_ACTIVE_KEY)).toBe(false);
  });

  it("clears localStorage even when the backend PATCH fails", async () => {
    api.patch.mockRejectedValue(new Error("500"));
    storage.setItem(ENABLED_KEY, "1");
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});

    await disableAppLock();

    expect(storage.has(ENABLED_KEY)).toBe(false);
    spy.mockRestore();
  });
});

// =============================================================================
//  fetchAppLockState / refreshAppLockState
// =============================================================================

describe("fetchAppLockState", () => {
  it("restores enabled state into localStorage", async () => {
    api.get.mockResolvedValue({
      data: {
        appLockEnabled: true,
        appLockTimeout: 90,
        appLockCredentialId: "AQID",
        lastActive: new Date("2026-01-01T00:00:00.000Z").toISOString(),
      },
    });
    const state = await fetchAppLockState();
    expect(state).toEqual({
      appLockEnabled: true,
      appLockTimeout: 90,
      appLockCredentialId: "AQID",
    });
    expect(storage.get(ENABLED_KEY)).toBe("1");
    expect(storage.get(TIMEOUT_KEY)).toBe("90");
    expect(storage.get(CREDENTIAL_KEY)).toBe("AQID");
    expect(Number(storage.get(LAST_ACTIVE_KEY))).toBe(
      new Date("2026-01-01T00:00:00.000Z").getTime()
    );
  });

  it("restores a lastActive Date object (not just ISO strings)", async () => {
    const d = new Date("2026-02-02T02:02:02.000Z");
    api.get.mockResolvedValue({
      data: {
        appLockEnabled: true,
        appLockTimeout: 60,
        appLockCredentialId: null,
        lastActive: d,
      },
    });
    await fetchAppLockState();
    expect(Number(storage.get(LAST_ACTIVE_KEY))).toBe(d.getTime());
  });

  it("restores a numeric lastActive and falls back to the default timeout", async () => {
    const ts = new Date("2026-03-03T03:03:03.000Z").getTime();
    api.get.mockResolvedValue({
      data: {
        appLockEnabled: true,
        // no appLockTimeout → String(appLockTimeout || DEFAULT_LOCK_TIMEOUT)
        appLockCredentialId: "AQAB",
        lastActive: ts,
      },
    });
    await fetchAppLockState();
    expect(storage.get(TIMEOUT_KEY)).toBe(String(DEFAULT_LOCK_TIMEOUT));
    expect(storage.get(CREDENTIAL_KEY)).toBe("AQAB");
    expect(storage.get(LAST_ACTIVE_KEY)).toBe(String(ts));
  });

  it("skips lastActive when it is absent from the backend payload", async () => {
    storage.setItem(LAST_ACTIVE_KEY, "111");
    api.get.mockResolvedValue({
      data: {
        appLockEnabled: true,
        appLockTimeout: 60,
        appLockCredentialId: "AQAB",
      },
    });
    await fetchAppLockState();
    // untouched by this call (no lastActive field)
    expect(storage.get(LAST_ACTIVE_KEY)).toBe("111");
  });

  it("ignores an unparseable lastActive string (keeps the prior value)", async () => {
    storage.setItem(LAST_ACTIVE_KEY, "111");
    api.get.mockResolvedValue({
      data: {
        appLockEnabled: true,
        appLockTimeout: 60,
        appLockCredentialId: null,
        lastActive: "definitely-not-a-date",
      },
    });
    await fetchAppLockState();
    expect(storage.get(LAST_ACTIVE_KEY)).toBe("111");
  });

  it("ignores lastActive values of unexpected types", async () => {
    storage.setItem(LAST_ACTIVE_KEY, "222");
    api.get.mockResolvedValue({
      data: {
        appLockEnabled: true,
        appLockTimeout: 60,
        appLockCredentialId: null,
        lastActive: { weird: true },
      },
    });
    await fetchAppLockState();
    expect(storage.get(LAST_ACTIVE_KEY)).toBe("222");
  });

  it("clears localStorage when the backend reports the lock disabled", async () => {
    api.get.mockResolvedValue({
      data: {
        appLockEnabled: false,
        appLockTimeout: 60,
        appLockCredentialId: null,
        lastActive: null,
      },
    });
    storage.setItem(ENABLED_KEY, "1");
    storage.setItem(CREDENTIAL_KEY, "AQAB");

    const state = await fetchAppLockState();

    expect(state.appLockEnabled).toBe(false);
    expect(storage.has(ENABLED_KEY)).toBe(false);
    expect(storage.has(CREDENTIAL_KEY)).toBe(false);
  });

  it("preserves localStorage and returns null on an API error (fail-closed)", async () => {
    api.get.mockRejectedValue(new Error("401"));
    storage.setItem(ENABLED_KEY, "1");
    storage.setItem(CREDENTIAL_KEY, "AQAB");
    storage.setItem(TIMEOUT_KEY, "60");
    storage.setItem(LAST_ACTIVE_KEY, "123");
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});

    const state = await fetchAppLockState();

    expect(state).toBeNull();
    // Secure fail-closed: on backend error the locally stored lock state is
    // PRESERVED so a page reload cannot bypass an enabled app lock.
    expect(storage.has(ENABLED_KEY)).toBe(true);
    expect(storage.has(CREDENTIAL_KEY)).toBe(true);
    expect(storage.has(TIMEOUT_KEY)).toBe(true);
    expect(storage.has(LAST_ACTIVE_KEY)).toBe(true);
    spy.mockRestore();
  });

  it("refreshAppLockState is a passthrough to fetchAppLockState", async () => {
    api.get.mockResolvedValue({ data: { appLockEnabled: false } });
    const state = await refreshAppLockState();
    expect(state.appLockEnabled).toBe(false);
  });
});

// =============================================================================
//  clearAppLock (sign-out)
// =============================================================================

describe("clearAppLock", () => {
  it("removes every app lock key from localStorage", () => {
    storage.setItem(ENABLED_KEY, "1");
    storage.setItem(CREDENTIAL_KEY, "AQAB");
    storage.setItem(TIMEOUT_KEY, "60");
    storage.setItem(LAST_ACTIVE_KEY, "1");

    clearAppLock();

    expect(storage.has(ENABLED_KEY)).toBe(false);
    expect(storage.has(CREDENTIAL_KEY)).toBe(false);
    expect(storage.has(TIMEOUT_KEY)).toBe(false);
    expect(storage.has(LAST_ACTIVE_KEY)).toBe(false);
  });
});
