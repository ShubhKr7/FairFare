// Unit tests for offlineGuard utility functions
import { describe, it, expect, beforeEach, vi, afterEach } from "vitest";

// Mock react-hot-toast with ESM default export
vi.mock("react-hot-toast", () => ({
  __esModule: true,
  default: {
    error: vi.fn(),
    success: vi.fn(),
    warning: vi.fn(),
    info: vi.fn(),
  },
}));

describe("offlineGuard - isAppOffline", () => {
  let isAppOffline;
  let guardOfflineAction;
  let toast;

  beforeEach(async () => {
    vi.clearAllMocks();

    // Import modules fresh for each test
    const toastModule = await import("react-hot-toast");
    toast = toastModule.default;

    const utils = await import("../../../src/utils/offlineGuard");
    isAppOffline = utils.isAppOffline;
    guardOfflineAction = utils.guardOfflineAction;
  });

  it("returns true when navigator.onLine is false", () => {
    vi.stubGlobal("navigator", { onLine: false });

    const result = isAppOffline();
    expect(result).toBe(true);
  });

  it("returns false when navigator.onLine is true", () => {
    vi.stubGlobal("navigator", { onLine: true });

    const result = isAppOffline();
    expect(result).toBe(false);
  });

  it("returns false when navigator is undefined (SSR)", () => {
    // The function checks typeof navigator !== "undefined" && !navigator.onLine
    vi.stubGlobal("navigator", undefined);

    const result = isAppOffline();
    expect(result).toBe(false);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });
});

describe("offlineGuard - guardOfflineAction", () => {
  let guardOfflineAction;
  let toast;

  beforeEach(async () => {
    vi.clearAllMocks();

    // Import modules fresh for each test
    const toastModule = await import("react-hot-toast");
    toast = toastModule.default;

    const utils = await import("../../../src/utils/offlineGuard");
    guardOfflineAction = utils.guardOfflineAction;
  });

  it("returns true when online (not offline)", () => {
    vi.stubGlobal("navigator", { onLine: true });

    const result = guardOfflineAction();
    expect(result).toBe(true);
  });

  it("returns false when offline: prevents the event and toasts an error", () => {
    vi.stubGlobal("navigator", { onLine: false });

    const event = {
      preventDefault: vi.fn(),
    };

    const result = guardOfflineAction(event);
    expect(result).toBe(false);
    expect(event.preventDefault).toHaveBeenCalled();
    expect(toast.error).toHaveBeenCalledWith("Please connect to the internet", { id: "offline-action", duration: 2000 });
  });

  it("returns false when event has no preventDefault method", () => {
    vi.stubGlobal("navigator", { onLine: false });

    // This should not throw - event.preventDefault() is optional
    const result = guardOfflineAction({});
    expect(result).toBe(false);
    expect(toast.error).toHaveBeenCalled();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });
});