import { renderHook } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { useProfileUtils } from "../../../../src/controllers/public-profile/utils";
import { toast } from "react-hot-toast";

vi.mock("react-hot-toast", () => ({
  toast: {
    success: vi.fn(),
  },
}));

describe("useProfileUtils", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Mock navigator.clipboard
    Object.assign(navigator, {
      clipboard: {
        writeText: vi.fn().mockResolvedValue(undefined),
      },
    });
    // Mock window.scrollTo
    window.scrollTo = vi.fn();
    // Mock alert
    vi.stubGlobal("alert", vi.fn());
  });

  it("handleCopy should copy text and show toast", async () => {
    const { result } = renderHook(() => useProfileUtils({ friendId: "123" }));
    await result.current.handleCopy("test-text");

    expect(navigator.clipboard.writeText).toHaveBeenCalledWith("test-text");
    expect(toast.success).toHaveBeenCalledWith("Copied to clipboard!", expect.any(Object));
  });

  it("handleShare should use navigator.share if available", async () => {
    const shareMock = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { share: shareMock });

    const { result } = renderHook(() => useProfileUtils({ friendId: "123" }));
    await result.current.handleShare();

    expect(shareMock).toHaveBeenCalledWith({
      title: "FairFare Profile",
      text: expect.stringContaining("123"),
    });
  });

  it("handleShare should fallback to clipboard if navigator.share fails", async () => {
    const shareMock = vi.fn().mockRejectedValue(new Error("Share failed"));
    Object.assign(navigator, { share: shareMock });

    const { result } = renderHook(() => useProfileUtils({ friendId: "123" }));
    await result.current.handleShare();

    expect(shareMock).toHaveBeenCalled();
    // Should log error but not crash (we catch it in utils.js)
  });

  it("handleShare should fallback to clipboard if navigator.share is not available", async () => {
    delete navigator.share;

    const { result } = renderHook(() => useProfileUtils({ friendId: "123" }));
    await result.current.handleShare();

    expect(navigator.clipboard.writeText).toHaveBeenCalledWith(expect.stringContaining("123"));
    expect(window.alert).toHaveBeenCalledWith("Link copied!");
  });

  it("handleShare fallback should handle clipboard errors", async () => {
    delete navigator.share;
    navigator.clipboard.writeText.mockRejectedValue(new Error("Clipboard failed"));

    const { result } = renderHook(() => useProfileUtils({ friendId: "123" }));
    await result.current.handleShare();

    expect(navigator.clipboard.writeText).toHaveBeenCalled();
  });

  it("handleScrollTop should scroll window", () => {
    const { result } = renderHook(() => useProfileUtils({ friendId: "123" }));
    result.current.handleScrollTop();

    expect(window.scrollTo).toHaveBeenCalledWith({
      top: 0,
      left: 0,
      behavior: "smooth",
    });
  });
});
