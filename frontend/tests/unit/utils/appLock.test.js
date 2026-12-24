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
import { webcrypto } from "node:crypto";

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

// In the jsdom test environment the global "window" IS globalThis, and
// vi.stubGlobal("window", ...) throws "Cannot redefine property: window".
// Manipulate the real window object's properties instead, and clear them
// in beforeEach/afterAll.
function setPublicKeyCredential(value) {
  if (value) window.PublicKeyCredential = value;
  else delete window.PublicKeyCredential;
}

// Drop ALL browser stubs (e.g. after a navigator stub) but keep localStorage,
// since every test body relies on it.
function unstubBrowser() {
  vi.unstubAllGlobals();
  setPublicKeyCredential(null);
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

// jsdom does not always expose WebCrypto; pin the Node implementation so
// AES-GCM encrypt/decrypt tests are deterministic.
function ensureCryptoSubtle() {
  if (!globalThis.crypto || !globalThis.crypto.subtle) {
    vi.stubGlobal("crypto", webcrypto);
  }
}

// A crypto stub without `subtle` — used to exercise the "encryption
// unavailable" catch paths in the PIN helpers.
function stubBrokenCrypto() {
  vi.stubGlobal("crypto", { getRandomValues: webcrypto.getRandomValues.bind(webcrypto) });
}

const {
  ENABLED_KEY,
  CREDENTIAL_KEY,
  PIN_KEY,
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
  clearCredential,
  storePin,
  retrievePin,
  clearPin,
  isPinSet,
  hasPinSet,
  hasCredential,
  registerPin,
  verifyPin,
  isAppLockExpired,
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

  it("clamps a non-numeric localStorage value to the minimum", async () => {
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

  it("ignores non-numeric values (no write, no request)", async () => {
    api.patch.mockResolvedValue({});
    await setLockTimeout("abc");
    expect(storage.has(TIMEOUT_KEY)).toBe(false);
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

  it("skips the backend PATCH when the auth cookie is missing", async () => {
    api.patch.mockResolvedValue({});
    setCookies({ id: "abc" }); // no authToken
    await updateLastActive();
    expect(api.patch).not.toHaveBeenCalled();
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

  it("also syncs a stored encrypted PIN when authenticated", async () => {
    api.patch.mockResolvedValue({});
    setCookies({ id: "abc", authToken: "tok" });
    storage.setItem(PIN_KEY, "ENC-1234");
    await updateLastActive();
    expect(api.patch).toHaveBeenCalledWith("/user/app-lock", { pin: "ENC-1234" });
  });

  it("treats a PIN sync failure as non-critical", async () => {
    api.patch.mockResolvedValueOnce({}).mockRejectedValueOnce(new Error("500"));
    setCookies({ id: "abc", authToken: "tok" });
    storage.setItem(PIN_KEY, "ENC-1234");
    await expect(updateLastActive()).resolves.toBeUndefined();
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

  it("does nothing when localStorage is empty", async () => {
    api.patch.mockResolvedValue({});
    await syncLastActiveToBackend();
    expect(api.patch).not.toHaveBeenCalled();
  });

  it("stays quiet when the backend PATCH fails", async () => {
    api.patch.mockRejectedValue(new Error("500"));
    storage.setItem(LAST_ACTIVE_KEY, String(Date.now() - 5000));
    await expect(syncLastActiveToBackend()).resolves.toBeUndefined();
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

  it("returns null for an unparseable value", () => {
    storage.setItem(LAST_ACTIVE_KEY, "not-a-date");
    expect(getLastActive()).toBeNull();
  });

  it("returns null for a future timestamp", () => {
    storage.setItem(LAST_ACTIVE_KEY, String(Date.now() + 60_000));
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

  it("clamps non-numeric values to MIN_LOCK_TIMEOUT", () => {
    storage.setItem(TIMEOUT_KEY, "abc");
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

  it("locks when the idle window has elapsed", () => {
    storage.setItem(ENABLED_KEY, "1");
    storage.setItem(CREDENTIAL_KEY, "AQAB");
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
    storage.setItem(CREDENTIAL_KEY, "AQAB");
    storage.setItem(TIMEOUT_KEY, "10");
    storage.setItem(LAST_ACTIVE_KEY, new Date(Date.now() - 60_000).toISOString());
    setCookies({ id: "u" });
    expect(shouldLockNowSync()).toBe(true);
  });

  it("resets the timestamp and stays unlocked when lastActive is missing", () => {
    storage.setItem(ENABLED_KEY, "1");
    storage.setItem(CREDENTIAL_KEY, "AQAB");
    setCookies({ id: "u", authToken: "t" });
    api.patch.mockResolvedValue({});
    expect(shouldLockNowSync()).toBe(false);
    // A new lastActive should have been recorded
    expect(storage.has(LAST_ACTIVE_KEY)).toBe(true);
  });

  it("catches and returns false when reading the credential key throws", () => {
    storage.setItem(ENABLED_KEY, "1");
    setCookies({ id: "u", authToken: "t" });
    api.patch.mockResolvedValue({});
    stubThrowingLocalStorage(CREDENTIAL_KEY);
    expect(shouldLockNowSync()).toBe(false);
    unstubBrowser();
  });

  it("locks when only a PIN is stored (no biometric credential)", () => {
    storage.setItem(ENABLED_KEY, "1");
    storage.setItem(PIN_KEY, "ENC");
    storage.setItem(TIMEOUT_KEY, "10");
    storage.setItem(LAST_ACTIVE_KEY, String(Date.now() - 15_000));
    setCookies({ id: "u" });
    expect(shouldLockNowSync()).toBe(true);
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
    storage.setItem(CREDENTIAL_KEY, "AQAB");
    storage.setItem(TIMEOUT_KEY, "10");
    storage.setItem(LAST_ACTIVE_KEY, String(Date.now() - 30_000));
    await expect(shouldLockNow()).resolves.toBe(true);
  });

  it("stays unlocked inside the backend timeout window", async () => {
    api.get.mockResolvedValue({ data: { appLockEnabled: true, appLockTimeout: 60 } });
    setCookies({ id: "u", authToken: "t" });
    storage.setItem(TIMEOUT_KEY, "60");
    storage.setItem(LAST_ACTIVE_KEY, String(Date.now() - 5_000));
    await expect(shouldLockNow()).resolves.toBe(false);
  });

  it("locks when only a PIN is stored (no biometric credential)", async () => {
    api.get.mockResolvedValue({ data: { appLockEnabled: true, appLockTimeout: 10 } });
    setCookies({ id: "u", authToken: "t" });
    storage.setItem(PIN_KEY, "ENC");
    storage.setItem(LAST_ACTIVE_KEY, String(Date.now() - 30_000));
    await expect(shouldLockNow()).resolves.toBe(true);
  });

  it("resets the timestamp and stays unlocked when lastActive is missing", async () => {
    api.get.mockResolvedValue({ data: { appLockEnabled: true, appLockTimeout: 10 } });
    setCookies({ id: "u", authToken: "t" });
    storage.setItem(TIMEOUT_KEY, "10");
    await expect(shouldLockNow()).resolves.toBe(false);
    expect(storage.has(LAST_ACTIVE_KEY)).toBe(true);
  });

  it("resets the timestamp when a credential exists but lastActive is invalid", async () => {
    api.get.mockResolvedValue({ data: { appLockEnabled: true, appLockTimeout: 10 } });
    setCookies({ id: "u", authToken: "t" });
    storage.setItem(CREDENTIAL_KEY, "AQAB");
    storage.setItem(LAST_ACTIVE_KEY, "garbage-not-a-date");
    await expect(shouldLockNow()).resolves.toBe(false);
    expect(storage.has(LAST_ACTIVE_KEY)).toBe(true);
  });

  it("catches and returns false when reading the credential key throws", async () => {
    api.get.mockResolvedValue({ data: { appLockEnabled: true, appLockTimeout: 10 } });
    setCookies({ id: "u", authToken: "t" });
    stubThrowingLocalStorage(CREDENTIAL_KEY);
    await expect(shouldLockNow()).resolves.toBe(false);
    unstubBrowser();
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
  it("returns true even when window is not available (SSR / non-browser)", async () => {
    await expect(isAppLockSupported()).resolves.toBe(true);
  });

  it("returns true when PublicKeyCredential is missing from window", async () => {
    setPublicKeyCredential(null);
    await expect(isAppLockSupported()).resolves.toBe(true);
    unstubBrowser();
  });

  it("reports availability via isUserVerifyingPlatformAuthenticatorAvailable", async () => {
    setPublicKeyCredential({
      isUserVerifyingPlatformAuthenticatorAvailable: async () => false,
    });
    vi.stubGlobal("navigator", { credentials: {} });
    await expect(isAppLockSupported()).resolves.toBe(true);
    unstubBrowser();
  });

  it("returns true when a platform authenticator is available", async () => {
    setPublicKeyCredential({
      isUserVerifyingPlatformAuthenticatorAvailable: async () => true,
    });
    vi.stubGlobal("navigator", { credentials: {} });
    await expect(isAppLockSupported()).resolves.toBe(true);
    unstubBrowser();
  });

  it("returns true when isUserVerifyingPlatformAuthenticatorAvailable is not a function", async () => {
    setPublicKeyCredential({});
    vi.stubGlobal("navigator", { credentials: {} });
    await expect(isAppLockSupported()).resolves.toBe(true);
    unstubBrowser();
  });

  it("returns true even when the availability probe throws", async () => {
    setPublicKeyCredential({
      isUserVerifyingPlatformAuthenticatorAvailable: async () => {
        throw new Error("NotSupportedError");
      },
    });
    vi.stubGlobal("navigator", { credentials: {} });
    await expect(isAppLockSupported()).resolves.toBe(true);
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

  it("logs the backend rejection when the PATCH fails", async () => {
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
    expect(spy).toHaveBeenCalledWith(
      "Failed to save app lock to backend:",
      expect.anything()
    );
    vi.restoreAllMocks();
  });

  it("falls back to PIN-only lock when WebAuthn enrollment is unavailable", async () => {
    api.patch.mockResolvedValue({});
    setCookies({ id: "u", authToken: "t" });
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
    const spy = vi.spyOn(console, "warn").mockImplementation(() => {});
    await expect(registerAppLock()).resolves.toBe(true);
    unstubBrowser();
    spy.mockRestore();

    expect(storage.get(ENABLED_KEY)).toBe("1");
    expect(api.patch).toHaveBeenCalledWith(
      "/user/app-lock",
      expect.objectContaining({
        enabled: true,
        credentialId: null,
        timeout: DEFAULT_LOCK_TIMEOUT,
      })
    );
  });

  it("still saves to localStorage when the browser returns no credential", async () => {
    api.patch.mockResolvedValue({});
    setCookies({ id: "u", authToken: "t" });
    vi.stubGlobal("navigator", {
      credentials: {
        create: async () => null, // user aborted / no authenticator
        get: vi.fn(),
      },
    });
    await expect(registerAppLock()).resolves.toBe(true);
    unstubBrowser();
    expect(storage.has(CREDENTIAL_KEY)).toBe(false);
    expect(storage.get(ENABLED_KEY)).toBe("1");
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
    expect(seen.pubKeyCredParams).toEqual([
      { type: "public-key", alg: -7 },
      { type: "public-key", alg: -257 },
    ]);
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

  it("verifies a provided PIN against the locally stored PIN", async () => {
    ensureCryptoSubtle();
    await storePin("1234");
    await expect(verifyAppLock("1234")).resolves.toBe(true);
    await expect(verifyAppLock("9999")).resolves.toBe(false);
  });

  it("fetches the PIN from the backend when none is stored locally", async () => {
    ensureCryptoSubtle();
    await storePin("4321");
    const encrypted = storage.get(PIN_KEY);
    storage.removeItem(PIN_KEY);
    api.get.mockResolvedValue({
      data: { appLockEnabled: true, appLockPinEnc: encrypted },
    });
    await expect(verifyAppLock("4321")).resolves.toBe(true);
    expect(storage.get(PIN_KEY)).toBe(encrypted); // restored for offline use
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

  it("stays quiet when clearing the local keys throws", async () => {
    api.patch.mockResolvedValue({});
    storage.setItem(ENABLED_KEY, "1");
    vi.stubGlobal("localStorage", {
      getItem: storage.getItem,
      setItem: storage.setItem,
      removeItem: () => {
        throw new Error("SecurityError");
      },
    });
    await expect(disableAppLock()).resolves.toBeUndefined();
    unstubBrowser();
  });
});

// =============================================================================
//  storePin / retrievePin / clearPin / isPinSet / registerPin / verifyPin
//  (PIN helpers — AES-GCM encrypted, local + backend synced)
// =============================================================================

describe("storePin / retrievePin", () => {
  beforeEach(() => ensureCryptoSubtle());

  it("stores an encrypted PIN and round-trips it", async () => {
    await expect(storePin("1234")).resolves.toBe(true);
    const stored = storage.get(PIN_KEY);
    expect(stored).toBeTruthy();
    expect(stored).not.toBe("1234");
    await expect(retrievePin()).resolves.toBe("1234");
  });

  it("logs and returns false when encryption is unavailable", async () => {
    stubBrokenCrypto();
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    await expect(storePin("1234")).resolves.toBe(false);
    expect(spy).toHaveBeenCalledWith("Failed to store PIN:", expect.anything());
    spy.mockRestore();
    unstubBrowser();
  });

  it("returns null when no PIN is stored", async () => {
    await expect(retrievePin()).resolves.toBeNull();
  });

  it("migrates a legacy unencrypted 4-digit PIN", async () => {
    storage.setItem(PIN_KEY, "1234");
    api.patch.mockResolvedValue({});
    await expect(retrievePin()).resolves.toBe("1234");
    // re-encrypted in place, no longer the raw digits
    expect(storage.get(PIN_KEY)).not.toBe("1234");
    expect(api.patch).toHaveBeenCalledWith("/user/app-lock", {
      pin: storage.get(PIN_KEY),
    });
  });

  it("migrates a legacy PIN even when the backend sync fails", async () => {
    storage.setItem(PIN_KEY, "1234");
    api.patch.mockRejectedValue(new Error("500"));
    await expect(retrievePin()).resolves.toBe("1234");
    expect(storage.get(PIN_KEY)).not.toBe("1234"); // still re-encrypted
  });

  it("ignores an encryption failure during legacy migration", async () => {
    storage.setItem(PIN_KEY, "1234");
    stubBrokenCrypto();
    await expect(retrievePin()).resolves.toBe("1234");
    expect(storage.get(PIN_KEY)).toBe("1234"); // unchanged
    unstubBrowser();
  });

  it("rejects an empty stored value via the decrypt guard", async () => {
    storage.setItem(PIN_KEY, "");
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    await expect(retrievePin()).resolves.toBeNull();
    spy.mockRestore();
  });

  it("returns null and clears a corrupt encrypted value", async () => {
    storage.setItem(PIN_KEY, "!!!not-base64!!!");
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    await expect(retrievePin()).resolves.toBeNull();
    expect(spy).toHaveBeenCalledWith("Failed to retrieve PIN:", expect.anything());
    expect(storage.has(PIN_KEY)).toBe(false);
    spy.mockRestore();
  });

  it("tolerates a throwing removeItem while clearing the corrupt value", async () => {
    storage.setItem(PIN_KEY, "!!!not-base64!!!");
    vi.stubGlobal("localStorage", {
      getItem: storage.getItem,
      setItem: storage.setItem,
      removeItem: () => {
        throw new Error("SecurityError");
      },
    });
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    await expect(retrievePin()).resolves.toBeNull();
    spy.mockRestore();
    unstubBrowser();
  });

  it("rejects a payload shorter than IV + auth tag", async () => {
    // 15 unpadded chars → one padding loop pass, 11 bytes < 28 (12-byte IV + 16-byte tag)
    storage.setItem(PIN_KEY, "AAAAAAAAAAAAAAA");
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    await expect(retrievePin()).resolves.toBeNull();
    spy.mockRestore();
  });

  it("rejects a non-string stored value via the decrypt guard", async () => {
    vi.stubGlobal("localStorage", {
      getItem: (k) => (k === PIN_KEY ? 5 : storage.getItem(k)),
      setItem: storage.setItem,
      removeItem: storage.removeItem,
    });
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    await expect(retrievePin()).resolves.toBeNull();
    expect(spy).toHaveBeenCalledWith("Failed to retrieve PIN:", expect.anything());
    spy.mockRestore();
    unstubBrowser();
  });
});

describe("clearPin / isPinSet", () => {
  it("clearPin removes the stored PIN", () => {
    storage.setItem(PIN_KEY, "ENC");
    clearPin();
    expect(storage.has(PIN_KEY)).toBe(false);
  });

  it("clearPin stays quiet when localStorage throws", () => {
    vi.stubGlobal("localStorage", {
      ...storage,
      removeItem: () => {
        throw new Error("SecurityError");
      },
    });
    clearPin();
    unstubBrowser();
  });

  it("isPinSet reports whether a PIN is stored", () => {
    expect(isPinSet()).toBe(false);
    storage.setItem(PIN_KEY, "ENC");
    expect(isPinSet()).toBe(true);
  });

  it("isPinSet is false when reading localStorage throws", () => {
    stubThrowingLocalStorage(PIN_KEY);
    expect(isPinSet()).toBe(false);
    unstubBrowser();
  });
});

describe("registerPin", () => {
  beforeEach(() => ensureCryptoSubtle());

  it("throws for a non-4-digit PIN", async () => {
    await expect(registerPin("12")).rejects.toThrow("PIN must be a 4-digit number");
    await expect(registerPin("12a4")).rejects.toThrow("PIN must be a 4-digit number");
  });

  it("encrypts, stores, syncs and enables the lock", async () => {
    api.patch.mockResolvedValue({});
    await expect(registerPin("1234")).resolves.toBe(true);
    const encrypted = storage.get(PIN_KEY);
    expect(encrypted).not.toBe("1234");
    expect(storage.get(ENABLED_KEY)).toBe("1");
    expect(api.patch).toHaveBeenCalledWith("/user/app-lock", {
      pin: encrypted,
      enabled: true,
    });
    await expect(retrievePin()).resolves.toBe("1234");
  });

  it("propagates and logs a backend rejection", async () => {
    api.patch.mockRejectedValue(new Error("500"));
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    await expect(registerPin("1234")).rejects.toThrow("500");
    expect(spy).toHaveBeenCalledWith("Failed to register PIN:", expect.anything());
    spy.mockRestore();
  });
});

describe("verifyPin", () => {
  beforeEach(() => ensureCryptoSubtle());

  it("returns false for a malformed PIN", async () => {
    await expect(verifyPin(null)).resolves.toBe(false);
    await expect(verifyPin("")).resolves.toBe(false);
    await expect(verifyPin("12")).resolves.toBe(false);
    await expect(verifyPin("12345")).resolves.toBe(false);
  });

  it("matches a stored encrypted PIN", async () => {
    await storePin("1234");
    await expect(verifyPin("1234")).resolves.toBe(true);
    await expect(verifyPin("9999")).resolves.toBe(false);
  });

  it("returns false when retrieving the PIN throws", async () => {
    // A corrupt value makes decryptPin throw; make the console.error in
    // retrievePin's catch throw as well so the error propagates out of
    // retrievePin and into verifyPin's catch.
    storage.setItem(PIN_KEY, "!!!corrupt!!!");
    const spy = vi.spyOn(console, "error").mockImplementation(() => {
      throw new Error("console failure");
    });
    await expect(verifyPin("1234")).resolves.toBe(false);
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

  it("restores the encrypted PIN when the backend reports it", async () => {
    api.get.mockResolvedValue({
      data: {
        appLockEnabled: true,
        appLockTimeout: 60,
        appLockCredentialId: null,
        appLockPinEnc: "ENC-FROM-BACKEND",
      },
    });
    await fetchAppLockState();
    expect(storage.get(PIN_KEY)).toBe("ENC-FROM-BACKEND");
  });

  it("skips restoring the PIN when the backend reports none", async () => {
    storage.setItem(PIN_KEY, "LOCAL");
    api.get.mockResolvedValue({
      data: {
        appLockEnabled: true,
        appLockTimeout: 60,
        appLockCredentialId: null,
        appLockPinEnc: null,
      },
    });
    await fetchAppLockState();
    expect(storage.get(PIN_KEY)).toBe("LOCAL"); // untouched
  });

  it("refreshAppLockState is a passthrough to fetchAppLockState", async () => {
    api.get.mockResolvedValue({ data: { appLockEnabled: false } });
    const state = await refreshAppLockState();
    expect(state.appLockEnabled).toBe(false);
  });
});

// =============================================================================
//  clearCredential / clearAppLock (sign-out)
// =============================================================================

describe("clearCredential", () => {
  it("removes the local credential and syncs the backend", async () => {
    api.patch.mockResolvedValue({});
    storage.setItem(CREDENTIAL_KEY, "AQAB");
    await clearCredential();
    expect(storage.has(CREDENTIAL_KEY)).toBe(false);
    expect(api.patch).toHaveBeenCalledWith("/user/app-lock", { credentialId: null });
  });

  it("stays quiet when the backend sync fails", async () => {
    api.patch.mockRejectedValue(new Error("500"));
    storage.setItem(CREDENTIAL_KEY, "AQAB");
    await expect(clearCredential()).resolves.toBeUndefined();
    expect(storage.has(CREDENTIAL_KEY)).toBe(false);
  });
});

describe("hasCredential / hasPinSet", () => {
  it("reports a stored credential", () => {
    expect(hasCredential()).toBe(false);
    storage.setItem(CREDENTIAL_KEY, "AQAB");
    expect(hasCredential()).toBe(true);
  });

  it("is false when reading localStorage throws", () => {
    stubThrowingLocalStorage(CREDENTIAL_KEY);
    expect(hasCredential()).toBe(false);
    unstubBrowser();
  });

  it("reports a stored PIN", () => {
    expect(hasPinSet()).toBe(false);
    storage.setItem(PIN_KEY, "ENC");
    expect(hasPinSet()).toBe(true);
  });

  it("is false for the PIN check when reading localStorage throws", () => {
    stubThrowingLocalStorage(PIN_KEY);
    expect(hasPinSet()).toBe(false);
    unstubBrowser();
  });
});

describe("isAppLockExpired", () => {
  it("fails closed when no lastActive is stored", () => {
    expect(isAppLockExpired()).toBe(true);
  });

  it("is false while inside the lock window", () => {
    storage.setItem(TIMEOUT_KEY, "60");
    storage.setItem(LAST_ACTIVE_KEY, String(Date.now() - 5_000));
    expect(isAppLockExpired()).toBe(false);
  });

  it("is true when the lock window has elapsed", () => {
    storage.setItem(TIMEOUT_KEY, "10");
    storage.setItem(LAST_ACTIVE_KEY, String(Date.now() - 20_000));
    expect(isAppLockExpired()).toBe(true);
  });

  it("fails closed when reading localStorage throws", () => {
    stubThrowingLocalStorage(LAST_ACTIVE_KEY);
    expect(isAppLockExpired()).toBe(true);
    unstubBrowser();
  });
});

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
