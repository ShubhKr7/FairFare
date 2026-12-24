// Frontend-only app lock via WebAuthn (fingerprint / device biometric) or PIN.
// A platform credential is enrolled on this origin and stored in the backend.
// The gate (AppLockGate) re-asserts the credential only when the session has
// been idle long enough for the user's configured "lock after" timeout.

import Cookies from "js-cookie";
import api from "./api";

export const ENABLED_KEY = "fairfare-applock-enabled";
export const CREDENTIAL_KEY = "fairfare-applock-credential";
export const PIN_KEY = "fairfare-applock-pin-enc";
export const TIMEOUT_KEY = "fairfare-applock-timeout";
export const LAST_ACTIVE_KEY = "fairfare-applock-last-active";

// Minimum lock timeout is 10 seconds - no "immediately" option
export const MIN_LOCK_TIMEOUT = 10;
export const DEFAULT_LOCK_TIMEOUT = 60; // seconds

/**
 * Encrypt a PIN value using Web Crypto API
 * Returns a base64url-encoded encrypted string
 */
const encryptPin = async (pin) => {
  const encoder = new TextEncoder();
  const data = encoder.encode(pin);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  // Derive a 128-bit key from the fixed string using SHA-256
  const hashedKey = await crypto.subtle.digest("SHA-256", encoder.encode("fairfare-app-lock-pin-v1"));
  const aesKey = await crypto.subtle.importKey(
    "raw",
    hashedKey.slice(0, 16), // Take first 128 bits (16 bytes) from SHA-256 hash
    { name: "AES-GCM" },
    false,
    ["encrypt", "decrypt"]
  );
  const encrypted = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    aesKey,
    data
  );
  // Combine IV and encrypted data
  const combined = new Uint8Array(iv.length + encrypted.byteLength);
  combined.set(iv, 0);
  combined.set(new Uint8Array(encrypted), iv.length);
  return bufferToBase64Url(combined);
};

/**
 * Decrypt a PIN value using Web Crypto API
 * Returns the decrypted PIN string
 */
const decryptPin = async (encryptedPinB64) => {
  if (!encryptedPinB64 || typeof encryptedPinB64 !== "string") {
    throw new Error("Invalid encrypted PIN data");
  }
  const encoder = new TextEncoder();
  const combined = base64UrlToBuffer(encryptedPinB64);
  // AES-GCM requires at least 12 bytes for IV + 16 bytes for authentication tag
  if (combined.length < 28) {
    throw new Error("Invalid encrypted PIN data: payload too short");
  }
  const iv = combined.slice(0, 12);
  const encryptedData = combined.slice(12);
  // Derive the same 128-bit key from the fixed string
  const hashedKey = await crypto.subtle.digest("SHA-256", encoder.encode("fairfare-app-lock-pin-v1"));
  const aesKey = await crypto.subtle.importKey(
    "raw",
    hashedKey.slice(0, 16), // Take first 128 bits (16 bytes) from SHA-256 hash
    { name: "AES-GCM" },
    false,
    ["encrypt", "decrypt"]
  );
  const decrypted = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv },
    aesKey,
    encryptedData
  );
  const decoder = new TextDecoder();
  return decoder.decode(decrypted);
};

const bufferToBase64Url = (buffer) => {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  bytes.forEach((b) => {
    binary += String.fromCharCode(b);
  });
  // Use standard Base64 encoding
  return btoa(binary);
};

const base64UrlToBuffer = (base64) => {
  // Support both standard Base64 and Base64URL
  let normalized = base64.replace(/-/g, "+").replace(/_/g, "/");
  while (normalized.length % 4 !== 0) {
    normalized += "=";
  }
  const binary = atob(normalized);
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
  // Also sync encrypted PIN if it's set (for offline -> online sync)
  try {
    const encryptedPin = localStorage.getItem(PIN_KEY);
    if (encryptedPin) {
      await api.patch("/user/app-lock", { pin: encryptedPin });
    }
  } catch {
    // PIN sync failure is non-critical for lock functionality
  }
};

/**
 * Sync last active timestamp to backend from localStorage (for backward compat)
 */
export const syncLastActiveToBackend = async () => {
  try {
    const last = parseLastActive(localStorage.getItem(LAST_ACTIVE_KEY));
    if (last != null) {
      await api.patch("/user/app-lock", { lastActive: new Date(last) });
    }
  } catch {
    // no-op
  }
};

// Parse a stored lastActive value (epoch-ms string, ISO string, or number)
// into a valid *past* timestamp in milliseconds. Returns null when the value
// is missing, unparseable, non-positive, or in the future.
const parseLastActive = (raw, now = Date.now()) => {
  if (raw == null) return null;
  const asNumber = Number(raw);
  let last;
  if (Number.isFinite(asNumber)) {
    last = asNumber;
  } else {
    const parsed = new Date(raw);
    if (!Number.isFinite(parsed.getTime())) return null;
    last = parsed.getTime();
  }
  if (!Number.isFinite(last) || last <= 0 || last > now) return null;
  return last;
};

/**
 * Get last active timestamp (from localStorage for immediate checks)
 * Handles both epoch milliseconds and ISO date strings
 */
export const getLastActive = () => {
  try {
    return parseLastActive(localStorage.getItem(LAST_ACTIVE_KEY));
  } catch {
    return null;
  }
};

// Store encrypted PIN in localStorage
export const storePin = async (pin) => {
  try {
    const encrypted = await encryptPin(pin);
    localStorage.setItem(PIN_KEY, encrypted);
    return true;
  } catch (err) {
    console.error("Failed to store PIN:", err);
    return false;
  }
};

export const retrievePin = async () => {
  try {
    const stored = localStorage.getItem(PIN_KEY);
    if (!stored) return null;

    // Migrate legacy unencrypted 4-digit PIN if present
    if (/^\d{4}$/.test(stored)) {
      try {
        const encrypted = await encryptPin(stored);
        localStorage.setItem(PIN_KEY, encrypted);
        api.patch("/user/app-lock", { pin: encrypted }).catch(() => {});
      } catch {
        // Ignore migration errors and still return the valid PIN
      }
      return stored;
    }

    return await decryptPin(stored);
  } catch (err) {
    console.error("Failed to retrieve PIN:", err);
    try {
      localStorage.removeItem(PIN_KEY);
    } catch {
      // no-op
    }
    return null;
  }
};

export const clearPin = () => {
  try {
    localStorage.removeItem(PIN_KEY);
  } catch {
    // no-op
  }
};

export const isPinSet = () => {
  try {
    return localStorage.getItem(PIN_KEY) != null;
  } catch {
    return false;
  }
};

/**
 * Register a 4-digit PIN and mark the lock as enabled with PIN auth
 * The PIN is encrypted and stored in localStorage and backend
 */
export const registerPin = async (pin) => {
  // Validate 4-digit PIN
  if (!/^\d{4}$/.test(pin)) {
    throw new Error("PIN must be a 4-digit number");
  }
  try {
    // Encrypt the PIN
    const encrypted = await encryptPin(pin);
    // Store encrypted PIN in localStorage
    localStorage.setItem(PIN_KEY, encrypted);
    // Sync to backend - send the encrypted PIN
    await api.patch("/user/app-lock", { pin: encrypted, enabled: true });
    // Mark as enabled locally
    localStorage.setItem(ENABLED_KEY, "1");
    return true;
  } catch (err) {
    console.error("Failed to register PIN:", err);
    throw err;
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

/**
 * Whether the app lock has expired and the gate should be shown on a
 * fresh page load. Uses the lastActive + timeout restored from the
 * backend (by fetchAppLockState) or stored locally. Fails closed: an
 * unknown activity timestamp means the lock is due.
 */
export const isAppLockExpired = () => {
  try {
    const last = parseLastActive(localStorage.getItem(LAST_ACTIVE_KEY));
    if (last == null) return true;
    return Date.now() - last >= getLockTimeoutSync() * 1000;
  } catch {
    return true;
  }
};

export const shouldLockNowSync = () => {
  try {
    if (!isAppLockEnabledSync() || !Cookies.get("id")) return false;

    // Check if we have a biometric credential or PIN stored
    const hasCredential = localStorage.getItem(CREDENTIAL_KEY) != null;
    const hasPin = isPinSet();

    if (!hasCredential && !hasPin) {
      // No auth method set up - restart the idle window
      updateLastActive();
      return false;
    }

    const last = parseLastActive(localStorage.getItem(LAST_ACTIVE_KEY));
    if (last == null) {
      updateLastActive(); // no valid timestamp - restart the idle window
      return false;
    }

    return Date.now() - last >= getLockTimeoutSync() * 1000;
  } catch {
    return false;
  }
};

/**
 * Check if the app should lock now based on inactivity
 * This is a client-side check using localStorage for the timestamp
 * Accepts either biometric credential OR PIN
 */
export const shouldLockNow = async () => {
  try {
    const enabled = await isAppLockEnabled();
    if (!enabled || !Cookies.get("id")) return false;

    // Check if we have a biometric credential or PIN stored
    const hasCredential = localStorage.getItem(CREDENTIAL_KEY) != null;
    const hasPin = isPinSet();

    if (!hasCredential && !hasPin) {
      // No auth method set up - restart the idle window
      updateLastActive();
      return false;
    }

    const last = parseLastActive(localStorage.getItem(LAST_ACTIVE_KEY));
    if (last == null) {
      updateLastActive(); // no valid timestamp - restart the idle window
      return false;
    }

    return Date.now() - last >= (await getLockTimeout()) * 1000;
  } catch {
    return false;
  }
};

export const isAppLockSupported = async () => {
  return true; // App lock via PIN and biometric is supported on all devices
};

/**
 * Enrolls a biometric credential and marks the lock as enabled
 * The browser shows the OS biometric prompt during enrollment
 */
export const registerAppLock = async () => {
  let credentialId = null;
  try {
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
        pubKeyCredParams: [
          { type: "public-key", alg: -7 },   // ES256
          { type: "public-key", alg: -257 }, // RS256
        ],
        authenticatorSelection: {
          authenticatorAttachment: "platform",
          userVerification: "required",
        },
        timeout: 60000,
      },
    });
    if (credential) {
      credentialId = bufferToBase64Url(credential.rawId);
      localStorage.setItem(CREDENTIAL_KEY, credentialId);
    }
  } catch (err) {
    console.warn("Biometric credential registration skipped or unsupported, enabling app lock with PIN:", err);
  }

  try {
    await api.patch("/user/app-lock", {
      enabled: true,
      credentialId,
      timeout: DEFAULT_LOCK_TIMEOUT,
    });
  } catch (err) {
    console.error("Failed to save app lock to backend:", err);
  }

  localStorage.setItem(ENABLED_KEY, "1");
  localStorage.setItem(TIMEOUT_KEY, String(DEFAULT_LOCK_TIMEOUT));
  await updateLastActive();
  return true;
};

/**
 * Whether a biometric credential is stored locally for this device.
 * verifyAppLock restores a missing local credential from the backend, so
 * after a failed fingerprint attempt this is false only when no
 * credential data exists anywhere.
 */
export const hasCredential = () => {
  try {
    return localStorage.getItem(CREDENTIAL_KEY) != null;
  } catch {
    return false;
  }
};

/**
 * Check if user has PIN set up (biometric or PIN authentication available)
 */
export const hasPinSet = () => {
  try {
    return localStorage.getItem(PIN_KEY) != null;
  } catch {
    return false;
  }
};

/**
 * Asserts the stored credential. Returns true when biometric succeeds.
 * Tries localStorage first, then falls back to backend if needed.
 * When PIN is set, tries PIN verification first (via verifyPin), then falls back to biometric.
 * @param {string} pin - Optional PIN to verify (passed from UI when user types their PIN)
 */
export const verifyAppLock = async (pin = null) => {
  // If a PIN was provided, verify it (syncing from backend if not yet in localStorage)
  if (pin) {
    if (!isPinSet()) {
      await fetchAppLockState();
    }
    return await verifyPin(pin);
  }

  // Fall back to biometric credential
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
      pin: null,
      timeout: DEFAULT_LOCK_TIMEOUT,
    });
  } catch (err) {
    console.error("Failed to disable app lock on backend:", err);
  }

  try {
    clearAllAppLockKeys();
  } catch {
    // no-op
  }
};

/**
 * Fetch and restore full app lock state from backend (including credentialId and PIN)
 * On failure (e.g., network error, 401), returns null but does NOT clear localStorage.
 * This preserves the locally-stored lock state so page reloads don't bypass the lock.
 * The gate (AppLockGate) will respect localStorage state on backend fetch errors.
 */
export const fetchAppLockState = async () => {
  try {
    const response = await api.get("/user/app-lock-status");
    const { appLockEnabled, appLockTimeout, appLockCredentialId, appLockPinEnc, lastActive } = response.data;

    if (appLockEnabled) {
      localStorage.setItem(ENABLED_KEY, "1");
      localStorage.setItem(TIMEOUT_KEY, String(appLockTimeout || DEFAULT_LOCK_TIMEOUT));
      if (appLockCredentialId) {
        localStorage.setItem(CREDENTIAL_KEY, appLockCredentialId);
      }
      // Restore encrypted PIN to localStorage for offline functionality
      if (appLockPinEnc) {
        localStorage.setItem(PIN_KEY, appLockPinEnc);
      }
      // Backend lastActive may be a Date, ISO string, or epoch milliseconds.
      const last = parseLastActive(lastActive);
      if (last != null) {
        localStorage.setItem(LAST_ACTIVE_KEY, String(last));
      }
    } else {
      clearAllAppLockKeys();
    }
    return { appLockEnabled, appLockTimeout, appLockCredentialId, appLockPinEnc };
  } catch (err) {
    console.error("Failed to fetch app lock state:", err);
    // DO NOT clear localStorage on error - preserve local state so page reload
    // doesn't bypass the lock. The AppLockGate will check localStorage first
    // and keep the gate locked if it was enabled locally.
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
 * Verify a PIN against the stored encrypted PIN
 * @param {string} pin - The PIN to verify
 * @returns {Promise<boolean>} - True if PIN matches
 */
export const verifyPin = async (pin) => {
  if (!pin || !/^\d{4}$/.test(pin)) return false;
  try {
    const storedPin = await retrievePin();
    return storedPin === pin;
  } catch {
    return false;
  }
};

/**
 * Internal helper: clear all app lock keys from localStorage
 */
const clearAllAppLockKeys = () => {
  localStorage.removeItem(ENABLED_KEY);
  localStorage.removeItem(CREDENTIAL_KEY);
  localStorage.removeItem(TIMEOUT_KEY);
  localStorage.removeItem(LAST_ACTIVE_KEY);
  localStorage.removeItem(PIN_KEY);
};

/**
 * Clear all app lock state from localStorage (called on sign out)
 */
export const clearAppLock = () => {
  clearAllAppLockKeys();
};

/**
 * Clear just the biometric credential (keep PIN and enabled status)
 * Used when user has no PIN but wants to remove their fingerprint
 */
export const clearCredential = async () => {
  try {
    localStorage.removeItem(CREDENTIAL_KEY);
    // Sync to backend
    await api.patch("/user/app-lock", { credentialId: null });
  } catch {
    // no-op
  }
};