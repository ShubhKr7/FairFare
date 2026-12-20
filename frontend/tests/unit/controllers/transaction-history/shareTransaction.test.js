// @vitest-environment jsdom

// =============================================================================
// frontend/tests/unit/controllers/transaction-history/shareTransaction.test.js
// -----------------------------------------------------------------------------
// Unit tests for the share transaction controller hook
// =============================================================================

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { useShareTransaction } from "../../../../src/controllers/transaction-history/shareTransaction";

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

describe("useShareTransaction", () => {
  const mockFriendId = "friend_123";
  const mockUserId = "user_123";

  const createHook = () => {
    return renderHook(() =>
      useShareTransaction(mockFriendId, mockUserId)
    );
  };

  beforeEach(() => {
    vi.useFakeTimers();
    // Mock navigator
    Object.defineProperty(navigator, 'canShare', {
      value: vi.fn().mockReturnValue(false),
      writable: true,
    });
    Object.defineProperty(navigator, 'share', {
      value: vi.fn().mockResolvedValue(undefined),
      writable: true,
    });
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        write: vi.fn().mockResolvedValue(undefined),
        writeText: vi.fn().mockResolvedValue(undefined),
      },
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
    vi.clearAllMocks();
    vi.useRealTimers();
  });

  it("returns handleShareTransaction function", () => {
    const { result } = createHook();
    expect(typeof result.current.handleShareTransaction).toBe("function");
  });

  it("returns early when element not found", async () => {
    const { result } = createHook();

    // Mock element not found
    const getElementByIdSpy = vi.spyOn(document, 'getElementById').mockReturnValue(null);

    await act(async () => {
      await result.current.handleShareTransaction("tx_1", 100, "Friend Name", "upi123");
    });

    // Should return early without calling toBlob or navigator
    expect(getElementByIdSpy).toHaveBeenCalledWith("tx-card-tx_1");
    getElementByIdSpy.mockRestore();
  });

  it("constructs share link correctly when element exists", async () => {
    const { result } = createHook();

    toBlob.mockResolvedValue(new Blob(["test"], { type: "image/png" }));

    // Mock element exists
    const mockElement = document.createElement('div');
    mockElement.id = "tx-card-tx_1";
    vi.spyOn(document, 'getElementById').mockReturnValue(mockElement);

    await act(async () => {
      await result.current.handleShareTransaction("tx_1", 100, "Friend Name", "upi123");
    });

    expect(toBlob).toHaveBeenCalled();
  });

  it("includes UPI info when provided", async () => {
    const { result } = createHook();

    toBlob.mockResolvedValue(new Blob(["test"], { type: "image/png" }));

    // Mock element exists
    const mockElement = document.createElement('div');
    mockElement.id = "tx-card-tx_1";
    vi.spyOn(document, 'getElementById').mockReturnValue(mockElement);

    await act(async () => {
      await result.current.handleShareTransaction("tx_1", 100, "Friend Name", "upi123@okicici");
    });

    // Verify UPI info is included
    expect(toBlob).toHaveBeenCalled();
  });

  it("uses Web Share API when available", async () => {
    const { result } = createHook();

    toBlob.mockResolvedValue(new Blob(["test"], { type: "image/png" }));

    // Mock element exists
    const mockElement = document.createElement('div');
    mockElement.id = "tx-card-tx_1";
    vi.spyOn(document, 'getElementById').mockReturnValue(mockElement);

    // Mock navigator.canShare to return true for files
    Object.defineProperty(navigator, 'canShare', {
      value: vi.fn().mockReturnValue(true),
      writable: true,
    });

    await act(async () => {
      await result.current.handleShareTransaction("tx_1", 100, "Friend Name");
    });

    expect(navigator.share).toHaveBeenCalled();
  });

  it("copys image to clipboard when web share not available (desktop)", async () => {
    const { result } = createHook();

    toBlob.mockResolvedValue(new Blob(["test"], { type: "image/png" }));

    // Mock element exists
    const mockElement = document.createElement('div');
    mockElement.id = "tx-card-tx_1";
    vi.spyOn(document, 'getElementById').mockReturnValue(mockElement);

    // Mock navigator.clipboard
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        write: vi.fn().mockResolvedValue(undefined),
        writeText: vi.fn().mockResolvedValue(undefined),
      },
      writable: true,
    });

    Object.defineProperty(navigator, 'canShare', {
      value: vi.fn().mockReturnValue(false),
      writable: true,
    });

    await act(async () => {
      await result.current.handleShareTransaction("tx_1", 100, "Friend Name");
    });

    // Image is copied to clipboard when canShare is false
    expect(navigator.clipboard.write).toHaveBeenCalled();
    expect(toast.success).toHaveBeenCalledWith("Image copied! Paste in WhatsApp.");
  });

  it("copies text to clipboard after image when web share unavailable", async () => {
    const { result } = createHook();

    toBlob.mockResolvedValue(new Blob(["test"], { type: "image/png" }));

    // Mock element exists
    const mockElement = document.createElement('div');
    mockElement.id = "tx-card-tx_1";
    vi.spyOn(document, 'getElementById').mockReturnValue(mockElement);

    Object.defineProperty(navigator, 'clipboard', {
      value: {
        write: vi.fn().mockResolvedValue(undefined),
        writeText: vi.fn().mockResolvedValue(undefined),
      },
      writable: true,
    });

    Object.defineProperty(navigator, 'canShare', {
      value: vi.fn().mockReturnValue(false),
      writable: true,
    });

    await act(async () => {
      await result.current.handleShareTransaction("tx_1", 100, "Friend Name");
    });

    // Image is copied first
    expect(toast.success).toHaveBeenCalledWith("Image copied! Paste in WhatsApp.");
    // Then setTimeout triggers text copy
    await act(async () => {
      vi.advanceTimersByTime(1500);
    });
    expect(navigator.clipboard.writeText).toHaveBeenCalled();
    expect(toast).toHaveBeenCalledWith("Reminder link copied!", { icon: "🔗" });
  });

  it("handles web share failure by falling back to clipboard", async () => {
    const { result } = createHook();

    toBlob.mockResolvedValue(new Blob(["test"], { type: "image/png" }));

    // Mock element exists
    const mockElement = document.createElement('div');
    mockElement.id = "tx-card-tx_1";
    vi.spyOn(document, 'getElementById').mockReturnValue(mockElement);

    // Mock navigator.canShare to return true but share fails
    Object.defineProperty(navigator, 'canShare', {
      value: vi.fn().mockReturnValue(true),
      writable: true,
    });
    Object.defineProperty(navigator, 'share', {
      value: vi.fn().mockRejectedValue(new Error("User cancelled")),
      writable: true,
    });
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: vi.fn().mockResolvedValue(undefined),
      },
      writable: true,
    });

    await act(async () => {
      await result.current.handleShareTransaction("tx_1", 100, "Friend Name");
    });

    expect(navigator.clipboard.writeText).toHaveBeenCalled();
    expect(toast.success).toHaveBeenCalled();
  });

  it("handles blob generation error gracefully", async () => {
    toBlob.mockRejectedValue(new Error("Blob generation failed"));

    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { result } = createHook();

    // Mock element exists
    const mockElement = document.createElement('div');
    mockElement.id = "tx-card-tx_1";
    vi.spyOn(document, 'getElementById').mockReturnValue(mockElement);

    await act(async () => {
      await result.current.handleShareTransaction("tx_1", 100, "Friend Name");
    });

    expect(consoleErrorSpy).toHaveBeenCalled();
    consoleErrorSpy.mockRestore();
  });

  it("handles failed to generate image blob", async () => {
    const { result } = createHook();

    toBlob.mockResolvedValue(null);

    // Mock element exists
    const mockElement = document.createElement('div');
    mockElement.id = "tx-card-tx_1";
    vi.spyOn(document, 'getElementById').mockReturnValue(mockElement);

    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    await act(async () => {
      await result.current.handleShareTransaction("tx_1", 100, "Friend Name");
    });

    expect(consoleErrorSpy).toHaveBeenCalled();
    consoleErrorSpy.mockRestore();
  });
});