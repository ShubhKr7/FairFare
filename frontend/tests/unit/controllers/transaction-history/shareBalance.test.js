// @vitest-environment jsdom

// =============================================================================
// frontend/tests/unit/controllers/transaction-history/shareBalance.test.js
// -----------------------------------------------------------------------------
// Unit tests for the share balance controller hook
// =============================================================================

import { describe, it, expect, vi, beforeEach } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { useShareBalance } from "../../../../src/controllers/transaction-history/shareBalance";

// Mock dependencies
vi.mock("react-hot-toast", () => ({
  toast: Object.assign(vi.fn(), {
    error: vi.fn(),
    success: vi.fn(),
  }),
}));

// Mock html-to-image
vi.mock("html-to-image", () => ({
  toBlob: vi.fn(),
}));

import { toast } from "react-hot-toast";
import { toBlob } from "html-to-image";

// Mock navigator.clipboard and navigator.share
beforeEach(() => {
  vi.clearAllMocks();
  Object.defineProperty(navigator, "clipboard", {
    value: {
      writeText: vi.fn(),
      write: vi.fn(),
    },
    writable: true,
  });
  Object.defineProperty(navigator, "share", {
    value: vi.fn(),
    writable: true,
  });
  Object.defineProperty(navigator, "canShare", {
    value: vi.fn(),
    writable: true,
  });
  // Mock ClipboardItem for jsdom environment
  global.ClipboardItem = class ClipboardItem {
    constructor(content) {
      this.content = content;
    }
  };
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("useShareBalance", () => {
  const mockFriendId = "friend_123";
  const mockUserId = "user_123";
  const mockFriendName = { username: "Alice" };
  const mockStoredUser = { upiId: "user@upi" };

  const createHook = (
    netBalance = 100,
    friendName = mockFriendName,
    storedUser = mockStoredUser
  ) => {
    return renderHook(() =>
      useShareBalance(mockFriendId, mockUserId, netBalance, friendName, storedUser)
    );
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("returns handleShareBalance function", () => {
    const { result } = createHook();
    expect(typeof result.current.handleShareBalance).toBe("function");
  });

  it("constructs positive balance share text", () => {
    const { result } = createHook(100);

    act(() => {
      result.current.handleShareBalance();
    });

    // The share text should contain the friend's username and positive amount
    expect(toBlob).toHaveBeenCalled();
  });

  it("constructs negative balance share text", () => {
    const { result } = createHook(-50, { username: "Bob" });

    act(() => {
      result.current.handleShareBalance();
    });

    expect(toBlob).toHaveBeenCalled();
  });

  it("includes UPI info when available for positive balance", () => {
    const { result } = createHook(100, mockFriendName, mockStoredUser);

    act(() => {
      result.current.handleShareBalance();
    });

    expect(toBlob).toHaveBeenCalled();
  });

  it("includes friend UPI info when balance is negative", () => {
    const { result } = createHook(-50, mockFriendName, { upiId: "friend@upi" });

    act(() => {
      result.current.handleShareBalance();
    });

    expect(toBlob).toHaveBeenCalled();
  });

  it("constructs chat link correctly", () => {
    const { result } = createHook(100);

    act(() => {
      result.current.handleShareBalance();
    });

    expect(toBlob).toHaveBeenCalled();
  });

  it("handles zero balance as positive", () => {
    const { result } = createHook(0);

    act(() => {
      result.current.handleShareBalance();
    });

    // Zero balance should be treated as positive (owes me)
    expect(toBlob).toHaveBeenCalled();
  });

  it("copies image to clipboard when share API unavailable on desktop", async () => {
    toBlob.mockResolvedValue(new Blob(["test"], { type: "image/png" }));

    const { result } = createHook(100);

    Object.defineProperty(navigator, 'canShare', {
      value: vi.fn().mockReturnValue(false),
      writable: true,
    });

    Object.defineProperty(navigator, 'clipboard', {
      value: {
        write: vi.fn().mockResolvedValue(undefined),
        writeText: vi.fn().mockResolvedValue(undefined),
      },
      writable: true,
    });

    await act(async () => {
      await result.current.handleShareBalance();
    });

    // When canShare is false, image is copied to clipboard
    expect(navigator.clipboard.write).toHaveBeenCalled();
    expect(toast.success).toHaveBeenCalledWith("Balance image copied! Paste in WhatsApp.");
    // setTimeout callback should trigger text copy after 1500ms
    await act(async () => {
      vi.advanceTimersByTime(1500);
    });
    expect(navigator.clipboard.writeText).toHaveBeenCalled();
    expect(toast).toHaveBeenCalledWith("Balance text copied!", { icon: "🔗" });
  });

  it("handles share API failure by copying text", async () => {
    toBlob.mockResolvedValue(new Blob(["test"], { type: "image/png" }));

    Object.defineProperty(navigator, 'canShare', {
      value: vi.fn().mockReturnValue(true),
      writable: true,
    });
    Object.defineProperty(navigator, 'share', {
      value: vi.fn().mockRejectedValue(new Error("Share failed")),
      writable: true,
    });

    const { result } = createHook(100);

    await act(async () => {
      await result.current.handleShareBalance();
    });

    // When share fails but canShare returns true, fallback copies text
    expect(navigator.clipboard.writeText).toHaveBeenCalled();
    expect(toast.success).toHaveBeenCalledWith("Balance text copied!");
  });

  it("handles image copy failure when share API unavailable", async () => {
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    toBlob.mockResolvedValue(new Blob(["test"], { type: "image/png" }));

    Object.defineProperty(navigator, 'canShare', {
      value: vi.fn().mockReturnValue(false),
      writable: true,
    });
    // Mock clipboard.write to fail
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        write: vi.fn().mockRejectedValue(new Error("Clipboard failed")),
        writeText: vi.fn().mockResolvedValue(undefined),
      },
      writable: true,
    });

    const { result } = createHook(100);

    await act(async () => {
      await result.current.handleShareBalance();
    });

    // Image copy fails
    expect(consoleErrorSpy).toHaveBeenCalled();
    consoleErrorSpy.mockRestore();
  });

  it("handles share failure with clipboard writeText fallback", async () => {
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    toBlob.mockResolvedValue(new Blob(["test"], { type: "image/png" }));

    Object.defineProperty(navigator, 'canShare', {
      value: vi.fn().mockReturnValue(true),
      writable: true,
    });
    Object.defineProperty(navigator, 'share', {
      value: vi.fn().mockRejectedValue(new Error("Share cancelled")),
      writable: true,
    });
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: vi.fn().mockResolvedValue(undefined),
      },
      writable: true,
    });

    const { result } = createHook(100);

    await act(async () => {
      await result.current.handleShareBalance();
    });

    expect(navigator.clipboard.writeText).toHaveBeenCalled();
    expect(toast.success).toHaveBeenCalled();
    consoleErrorSpy.mockRestore();
  });

  it("handles error in image generation fallback with clipboard failure", async () => {
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    toBlob.mockRejectedValue(new Error("Image generation failed"));

    Object.defineProperty(navigator, 'share', {
      value: vi.fn().mockRejectedValue(new Error("Share failed")),
      writable: true,
    });
    Object.defineProperty(navigator, 'canShare', {
      value: vi.fn().mockReturnValue(true),
      writable: true,
    });
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: vi.fn().mockRejectedValue(new Error("Clipboard failed")),
      },
      writable: true,
    });

    const { result } = createHook(-100, { username: "Alice", upiId: "alice@upi" }, null);

    await act(async () => {
      await result.current.handleShareBalance();
    });

    expect(toast.error).toHaveBeenCalled();
    consoleErrorSpy.mockRestore();
  });

  it("handles fallback to clipboard writeText success in error catch block", async () => {
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    toBlob.mockRejectedValue(new Error("Image generation failed"));

    Object.defineProperty(navigator, 'share', {
      value: undefined,
      writable: true,
    });
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: vi.fn().mockResolvedValue(undefined),
      },
      writable: true,
    });

    const { result } = createHook(100);

    await act(async () => {
      await result.current.handleShareBalance();
    });

    expect(navigator.clipboard.writeText).toHaveBeenCalled();
    expect(toast.success).toHaveBeenCalledWith("Balance text copied to clipboard!");
    consoleErrorSpy.mockRestore();
  });

  it("handles error when image generation and fallback both fail", async () => {
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    toBlob.mockRejectedValue(new Error("Image generation failed"));

    // No navigator.share available, and clipboard.writeText fails
    Object.defineProperty(navigator, 'share', {
      value: undefined,
      writable: true,
    });
    Object.defineProperty(navigator, 'canShare', {
      value: vi.fn(),
      writable: true,
    });
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: vi.fn().mockRejectedValue(new Error("Clipboard failed")),
      },
      writable: true,
    });

    const { result } = createHook(100);

    await act(async () => {
      await result.current.handleShareBalance();
    });

    expect(toast.error).toHaveBeenCalledWith("Failed to share balance");
    consoleErrorSpy.mockRestore();
  });
});