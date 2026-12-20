// Unit tests for authFetch utility functions
import { describe, it, expect, vi, afterAll, beforeEach, afterEach } from "vitest";

// Mock js-cookie module
const cookies = {};
vi.mock("js-cookie", () => ({
  default: {
    get: (key) => (key in cookies ? cookies[key] : undefined),
    set: vi.fn(),
    remove: vi.fn(),
  },
}));

// Import after mocks are set up
const { authFetch } = await import("../../../src/utils/authFetch");

describe("authFetch", () => {
  beforeEach(() => {
    for (const k of Object.keys(cookies)) delete cookies[k];
  });

  afterAll(() => {
    vi.unstubAllGlobals();
  });

  it("throws error when offline (navigator.onLine is false)", async () => {
    // Create mock navigator with onLine: false
    const mockNavigator = { onLine: false };
    vi.stubGlobal("navigator", mockNavigator);

    await expect(
      authFetch("https://example.com/api/test")
    ).rejects.toThrow("Please connect to the internet");

    vi.unstubAllGlobals();
  });

  it("does not throw when online with valid headers", async () => {
    vi.stubGlobal("navigator", { onLine: true });

    cookies.authToken = "test-token-123";
    cookies.id = "user-123";

    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ success: true }),
    });
    vi.stubGlobal("fetch", mockFetch);

    await expect(authFetch("https://example.com/api/test")).resolves.toBeTruthy();
    expect(mockFetch).toHaveBeenCalledWith(
      "https://example.com/api/test",
      expect.objectContaining({
        headers: expect.objectContaining({
          Authorization: "Bearer test-token-123",
          id: "user-123",
          "Content-Type": "application/json",
        }),
      })
    );

    vi.unstubAllGlobals();
  });

  it("does not add Content-Type when body is FormData", async () => {
    vi.stubGlobal("navigator", { onLine: true });

    cookies.authToken = "test-token-123";
    cookies.id = "user-123";

    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ success: true }),
    });
    vi.stubGlobal("fetch", mockFetch);

    const formData = new FormData();
    formData.append("key", "value");

    await expect(
      authFetch("https://example.com/api/test", {
        body: formData,
      })
    ).resolves.toBeTruthy();

    const calls = mockFetch.mock.calls;
    const lastCall = calls[calls.length - 1];
    // Content-Type should not be set when body is FormData
    expect(lastCall[1].headers).not.toHaveProperty("Content-Type");

    vi.unstubAllGlobals();
  });

  it("handles missing token gracefully", async () => {
    vi.stubGlobal("navigator", { onLine: true });

    // No token or id set
    cookies.authToken = undefined;
    cookies.id = undefined;

    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ success: true }),
    });
    vi.stubGlobal("fetch", mockFetch);

    await authFetch("https://example.com/api/test");
    expect(mockFetch).toHaveBeenCalledWith(
      "https://example.com/api/test",
      expect.objectContaining({
        headers: expect.objectContaining({
          Authorization: "",
          id: undefined,
        }),
      })
    );

    vi.unstubAllGlobals();
  });

  it("merges custom headers with defaults", async () => {
    vi.stubGlobal("navigator", { onLine: true });

    cookies.authToken = "test-token";
    cookies.id = "user-789";

    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ success: true }),
    });
    vi.stubGlobal("fetch", mockFetch);

    await authFetch("https://example.com/api/test", {
      headers: { "x-custom": "value" },
    });

    const calls = mockFetch.mock.calls;
    const lastCall = calls[calls.length - 1];
    expect(lastCall[1].headers["x-custom"]).toBe("value");

    vi.unstubAllGlobals();
  });
});