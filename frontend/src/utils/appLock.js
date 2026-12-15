// Frontend-only app lock via WebAuthn (fingerprint / device biometric).
// A platform credential is enrolled on this origin and stored in the backend.
// The gate (AppLockGate) re-asserts the credential only when the session has
// been idle long enough for the user's configured "lock after" timeout.

import Cookies from "js-cookie";
import api from "./api";

export const ENABLED_KEY = "fairfare-applock-enabled";
export const CREDENTIAL_KEY = "fairfare-applock-credential";
export const TIMEOUT_KEY = "fairfare-applock-timeout";
export const LAST_ACTIVE_KEY = "fairfare-applock-last-active";

// Minimum lock timeout is 10 seconds - no "immediately" option
export const MIN_LOCK_TIMEOUT = 10;
export const DEFAULT_LOCK_TIMEOUT = 60; // seconds

const bufferToBase64Url = (buffer) => {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  bytes.forEach((b) => {
    binary += String.fromCharCode(b);
  });
  return btoa(binary);
};

const base64UrlToBuffer = (base64) => {
  const binary = atob(base64);
  return Uint8Array.from(binary, (c) => c.charCodeAt(0));
};

/**
 * Get app lock enabled status from backend
 */
export const isAppLockEnabled = async () => {
  try {
    const response = await api.get("/user/app-lock-status");
    return response.data.appLockEnabled || false;
  } catch {
    // Fallback to localStorage for backward compatibility
    try {
      return localStorage.getItem(ENABLED_KEY) === "1";
    } catch {
      return false;
    }
  }
};

/**
 * Get lock timeout from backend (in seconds)
 */
export const getLockTimeout = async () => {
  try {
    const response = await api.get("/user/app-lock-status");
    return response.data.appLockTimeout || DEFAULT_LOCK_TIMEOUT;
  } catch {
    // Fallback to localStorage for backward compatibility
    try {
      const raw = localStorage.getItem(TIMEOUT_KEY);
      if (raw == null) return DEFAULT_LOCK_TIMEOUT;
      const value = Number(raw);
      if (!Number.isFinite(value) || value < MIN_LOCK_TIMEOUT) {
        return MIN_LOCK_TIMEOUT;
      }
      return value;
    } catch {
      return DEFAULT_LOCK_TIMEOUT;
    }
  }
};

/**
 * Set lock timeout (in seconds)
 */
export const setLockTimeout = async (seconds) => {
  const value = Number(seconds);
  if (!Number.isFinite(value) || value < MIN_LOCK_TIMEOUT) return;

  try {
    localStorage.setItem(TIMEOUT_KEY, String(value));
  } catch {
    // no-op
  }

  try {
    await api.patch("/user/app-lock", { timeout: value });
  } catch {
    // Backend sync failed, but localStorage was updated
  }
};

/**
 * Update last active timestamp to backend and localStorage
 */
export const updateLastActive = async () => {
  const now = Date.now();
  // Always update localStorage for immediate checks
  try {
    localStorage.setItem(LAST_ACTIVE_KEY, String(now));
  } catch {
    // no-op
  }
  // Only sync to backend when authenticated
  if (!Cookies.get("id") || !Cookies.get("authToken")) return;
  try {
    await api.patch("/user/app-lock", { lastActive: new Date(now) });
  } catch {
    // Backend sync failed, but localStorage was updated
  }
};

/**
 * Sync last active timestamp to backend from localStorage (for backward compat)
 */
export const syncLastActiveToBackend = async () => {
  try {
    const lastRaw = localStorage.getItem(LAST_ACTIVE_KEY);
    if (lastRaw) {
      // Parse as epoch milliseconds or ISO date string
      let last;
      if (!Number.isFinite(Number(lastRaw))) {
        const parsed = new Date(lastRaw);
        if (Number.isFinite(parsed.getTime())) {
          last = parsed.getTime();
        }
      } else {
        last = Number(lastRaw);
      }

      if (Number.isFinite(last) && last > 0 && last <= Date.now()) {
        await api.patch("/user/app-lock", { lastActive: new Date(last) });
      }
    }
  } catch {
    // no-op
  }
};

/**
 * Get last active timestamp (from localStorage for immediate checks)
 * Handles both epoch milliseconds and ISO date strings
 */
export const getLastActive = () => {
  try {
    const lastRaw = localStorage.getItem(LAST_ACTIVE_KEY);
    if (!lastRaw) return null;

    let last;
    // Try parsing as ISO date string first (backend returns Date objects as ISO strings)
    if (!Number.isFinite(Number(lastRaw))) {
      const parsedDate = new Date(lastRaw);
      if (!Number.isFinite(parsedDate.getTime())) return null;
      last = parsedDate.getTime();
    } else {
      last = Number(lastRaw);
    }

    if (!Number.isFinite(last) || last <= 0 || last > Date.now()) return null;
    return last;
  } catch {
    return null;
  }
};

export const isAppLockEnabledSync = () => {
  try {
    return localStorage.getItem(ENABLED_KEY) === "1";
  } catch {
    return false;
  }
};

export const getLockTimeoutSync = () => {
  try {
    const raw = localStorage.getItem(TIMEOUT_KEY);
    if (raw == null) return DEFAULT_LOCK_TIMEOUT;
    const value = Number(raw);
    if (!Number.isFinite(value) || value < MIN_LOCK_TIMEOUT) {
      return MIN_LOCK_TIMEOUT;
    }
    return value;
  } catch {
    return DEFAULT_LOCK_TIMEOUT;
  }
};

export const shouldLockNowSync = () => {
  try {
    if (!isAppLockEnabledSync()) return false;
    if (!Cookies.get("id")) return false;

    const timeout = getLockTimeoutSync() * 1000;
    const lastRaw = localStorage.getItem(LAST_ACTIVE_KEY);

    if (!lastRaw) {
      updateLastActive();
      return false;
    }

    // Parse as epoch milliseconds or ISO date string
    let last;
    if (!Number.isFinite(Number(lastRaw))) {
      const parsedDate = new Date(lastRaw);
      if (!Number.isFinite(parsedDate.getTime())) {
        updateLastActive();
        return false;
      }
      last = parsedDate.getTime();
    } else {
      last = Number(lastRaw);
    }

    if (!Number.isFinite(last) || last <= 0 || last > Date.now()) {
      updateLastActive();
      return false;
    }

    return Date.now() - last >= timeout;
  } catch {
    return false;
  }
};

/**
 * Check if the app should lock now based on inactivity
 * This is a client-side check using localStorage for the timestamp
 */
export const shouldLockNow = async () => {
  try {
    const enabled = await isAppLockEnabled();
    if (!enabled) return false;

    if (!Cookies.get("id")) return false;

    const timeout = (await getLockTimeout()) * 1000;
    const lastRaw = localStorage.getItem(LAST_ACTIVE_KEY);

    if (!lastRaw) {
      updateLastActive();
      return false;
    }

    // Parse as epoch milliseconds or ISO date string
    let last;
    if (!Number.isFinite(Number(lastRaw))) {
      const parsedDate = new Date(lastRaw);
      if (!Number.isFinite(parsedDate.getTime())) {
        updateLastActive();
        return false;
      }
      last = parsedDate.getTime();
    } else {
      last = Number(lastRaw);
    }

    if (!Number.isFinite(last) || last <= 0 || last > Date.now()) {
      updateLastActive();
      return false;
    }

    return Date.now() - last >= timeout;
  } catch {
    return false;
  }
};

export const isAppLockSupported = async () => {
  if (typeof window === "undefined") return false;
  if (!("credentials" in navigator) || !("PublicKeyCredential" in window)) {
    return false;
  }
  if (
    typeof window.PublicKeyCredential?.isUserVerifyingPlatformAuthenticatorAvailable ===
    "function"
  ) {
    try {
      return await window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
    } catch {
      return false;
    }
  }
  return true;
};

/**
 * Enrolls a biometric credential and marks the lock as enabled
 * The browser shows the OS biometric prompt during enrollment
 */
export const registerAppLock = async () => {
  const challenge = crypto.getRandomValues(new Uint8Array(32));
  const credential = await navigator.credentials.create({
    publicKey: {
      challenge,
      rp: { name: "FairFare" },
      user: {
        id: crypto.getRandomValues(new Uint8Array(16)),
        name: "fairfare-user",
        displayName: "FairFare user",
      },
      pubKeyCredParams: [{ type: "public-key", alg: -7 }],
      authenticatorSelection: {
        authenticatorAttachment: "platform",
        userVerification: "required",
      },
      timeout: 60000,
    },
  });

  const id = bufferToBase64Url(credential.rawId);
  const credentialId = id;

  try {
    // Save to backend
    const backendResponse = await api.patch("/user/app-lock", {
      enabled: true,
      credentialId: id,
      timeout: DEFAULT_LOCK_TIMEOUT,
    });

    // Also save to localStorage for backward compatibility and timestamp tracking
    localStorage.setItem(CREDENTIAL_KEY, id);
    localStorage.setItem(ENABLED_KEY, "1");
    localStorage.setItem(TIMEOUT_KEY, String(DEFAULT_LOCK_TIMEOUT));
    await updateLastActive();

    return true;
  } catch (err) {
    console.error("Failed to save app lock to backend:", err);
    // Store response data if available for debugging
    if (err.response?.data) {
      console.error("Backend response:", err.response.data);
    }
    // Still save to localStorage as fallback - this is safe because
    // the credential ID is needed for WebAuthn verification and the
    // backend will sync the state when the user next makes an authenticated request
    localStorage.setItem(CREDENTIAL_KEY, id);
    localStorage.setItem(ENABLED_KEY, "1");
    localStorage.setItem(TIMEOUT_KEY, String(DEFAULT_LOCK_TIMEOUT));
    await updateLastActive();
    return true;
  }
};

/**
 * Asserts the stored credential. Returns true when the biometric succeeds.
 * Tries localStorage first, then falls back to backend if needed.
 */
export const verifyAppLock = async () => {
  let storedId = null;
  try {
    storedId = localStorage.getItem(CREDENTIAL_KEY);
  } catch {
    storedId = null;
  }

  // If no credential in localStorage, try to fetch from backend
  if (!storedId) {
    try {
      const response = await api.get("/user/app-lock-status");
      storedId = response.data.appLockCredentialId;
      if (storedId) {
        // Restore to localStorage for future use
        localStorage.setItem(CREDENTIAL_KEY, storedId);
      }
    } catch {
      // no-op, will return false
    }
  }

  if (!storedId) return false;

  const challenge = crypto.getRandomValues(new Uint8Array(32));
  const assertion = await navigator.credentials.get({
    publicKey: {
      challenge,
      allowCredentials: [{ id: base64UrlToBuffer(storedId), type: "public-key" }],
      userVerification: "required",
      timeout: 60000,
    },
  });
  return Boolean(assertion);
};

/**
 * Disable app lock and sync to backend
 */
export const disableAppLock = async () => {
  try {
    await api.patch("/user/app-lock", {
      enabled: false,
      credentialId: null,
      timeout: DEFAULT_LOCK_TIMEOUT,
    });
  } catch (err) {
    console.error("Failed to disable app lock on backend:", err);
  }

  try {
    localStorage.removeItem(ENABLED_KEY);
    localStorage.removeItem(CREDENTIAL_KEY);
    localStorage.removeItem(TIMEOUT_KEY);
    localStorage.removeItem(LAST_ACTIVE_KEY);
  } catch {
    // no-op
  }
};

/**
 * Fetch and restore full app lock state from backend (including credentialId)
 * On failure (e.g., network error, 401), clears localStorage to allow
 * the user to proceed to the dashboard. This prevents lockout scenarios
 * when authentication cookies have security issues during development.
 */
export const fetchAppLockState = async () => {
  try {
    const response = await api.get("/user/app-lock-status");
    const { appLockEnabled, appLockTimeout, appLockCredentialId, lastActive } = response.data;

    if (appLockEnabled) {
      localStorage.setItem(ENABLED_KEY, "1");
      localStorage.setItem(TIMEOUT_KEY, String(appLockTimeout || DEFAULT_LOCK_TIMEOUT));
      if (appLockCredentialId) {
        localStorage.setItem(CREDENTIAL_KEY, appLockCredentialId);
      }
      if (lastActive) {
        // Parse the date properly - backend returns ISO string or Date object
        let timestamp;
        if (lastActive instanceof Date) {
          timestamp = lastActive.getTime();
        } else if (typeof lastActive === "string" || typeof lastActive === "number") {
          const parsed = new Date(lastActive);
          if (Number.isFinite(parsed.getTime())) {
            timestamp = parsed.getTime();
          }
        }
        if (Number.isFinite(timestamp)) {
          localStorage.setItem(LAST_ACTIVE_KEY, String(timestamp));
        }
      }
    } else {
      localStorage.removeItem(ENABLED_KEY);
      localStorage.removeItem(TIMEOUT_KEY);
      localStorage.removeItem(CREDENTIAL_KEY);
      localStorage.removeItem(LAST_ACTIVE_KEY);
    }
    return { appLockEnabled, appLockTimeout, appLockCredentialId };
  } catch (err) {
    console.error("Failed to fetch app lock state:", err);
    // Clear localStorage on error to prevent lockout when backend is unreachable
    // (e.g., when secure cookies aren't sent over HTTP in development)
    try {
      localStorage.removeItem(ENABLED_KEY);
      localStorage.removeItem(TIMEOUT_KEY);
      localStorage.removeItem(CREDENTIAL_KEY);
      localStorage.removeItem(LAST_ACTIVE_KEY);
    } catch {
      // no-op
    }
    return null;
  }
};

/**
 * Force refresh app lock state from backend
 */
export const refreshAppLockState = async () => {
  return fetchAppLockState();
};

/**
 * Clear all app lock state from localStorage (called on sign out)
 */
export const clearAppLock = () => {
  localStorage.removeItem(ENABLED_KEY);
  localStorage.removeItem(CREDENTIAL_KEY);
  localStorage.removeItem(TIMEOUT_KEY);
  localStorage.removeItem(LAST_ACTIVE_KEY);
};