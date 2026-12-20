// @vitest-environment jsdom

// =============================================================================
// frontend/tests/unit/controllers/trip-details/banner-actions.test.js
// -----------------------------------------------------------------------------
// Unit tests for the banner actions controllers
// =============================================================================

import { describe, it, expect, vi, beforeEach } from "vitest";
import { act, renderHook } from "@testing-library/react";

// Mock api module
vi.mock("../../../../src/utils/api", () => ({
  default: {
    get: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
  },
}));

// Import api for access to mocked functions
import api from "../../../../src/utils/api";

// Mock toast
vi.mock("react-hot-toast", () => ({
  default: {
    error: vi.fn(),
    success: vi.fn(),
  },
}));

import {
  useHandleBannerUpload,
  useHandleBannerDelete,
} from "../../../../src/controllers/trip-details/banner-actions";

describe("useHandleBannerUpload", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should return an object with handleBannerUpload function", () => {
    const { result } = renderHook(() =>
      useHandleBannerUpload("trip_123", vi.fn(), vi.fn())
    );
    expect(typeof result.current.handleBannerUpload).toBe("function");
  });

  it("should reject non-image files", async () => {
    const mockSetIsUploadingBanner = vi.fn();
    const { result } = renderHook(() =>
      useHandleBannerUpload(
        "trip_123",
        vi.fn(),
        mockSetIsUploadingBanner
      )
    );

    await act(async () => {
      await result.current.handleBannerUpload({
        target: {
          files: [new File(["data"], "text.txt", { type: "text/plain" })],
        },
      });
    });

    expect(mockSetIsUploadingBanner).not.toHaveBeenCalled();
  });

  it("should accept valid image files", async () => {
    const mockRes = { status: 200, data: { group: { bannerUrl: "https://example.com/banner.jpg", bannerId: "banner_1" } } };
    api.put.mockResolvedValueOnce(mockRes);
    const mockSetTripDetails = vi.fn((prev) => prev);
    const mockSetIsUploadingBanner = vi.fn();

    const { result } = renderHook(() =>
      useHandleBannerUpload(
        "trip_123",
        mockSetTripDetails,
        mockSetIsUploadingBanner
      )
    );

    const file = new File(["data"], "banner.jpg", { type: "image/jpeg" });
    const event = {
      target: { files: [file] },
    };

    await act(async () => {
      await result.current.handleBannerUpload(event);
    });

    expect(mockSetIsUploadingBanner).toHaveBeenCalledWith(true);
    expect(mockSetTripDetails).toHaveBeenCalledWith(expect.any(Function));
    // Execute the functional updater to cover the spread assignment
    const updaterFn = mockSetTripDetails.mock.calls[0][0];
    const updated = updaterFn(mockRes.data.group);
    expect(updated).toEqual({ ...mockRes.data.group, bannerUrl: "https://example.com/banner.jpg", bannerId: "banner_1" });
    expect(mockSetIsUploadingBanner).toHaveBeenCalledWith(false);
  });

  it("should handle upload errors gracefully", async () => {
    api.put.mockRejectedValueOnce(new Error("Network error"));
    const mockSetIsUploadingBanner = vi.fn();

    const { result } = renderHook(() =>
      useHandleBannerUpload(
        "trip_123",
        vi.fn(),
        mockSetIsUploadingBanner
      )
    );

    const file = new File(["data"], "banner.jpg", { type: "image/jpeg" });
    const event = {
      target: { files: [file] },
    };

    await act(async () => {
      await result.current.handleBannerUpload(event);
    });

    expect(mockSetIsUploadingBanner).toHaveBeenCalledWith(false);
  });

  it("returns early when no file is selected", async () => {
    const mockSetIsUploadingBanner = vi.fn();
    const mockSetTripDetails = vi.fn();
    const { result } = renderHook(() =>
      useHandleBannerUpload("trip_123", mockSetTripDetails, mockSetIsUploadingBanner)
    );

    await act(async () => {
      await result.current.handleBannerUpload({ target: { files: [] } });
    });

    expect(mockSetIsUploadingBanner).not.toHaveBeenCalled();
    expect(mockSetTripDetails).not.toHaveBeenCalled();
    expect(api.put).not.toHaveBeenCalled();
  });

  it("skips success handling when the upload response is not 200", async () => {
    api.put.mockResolvedValueOnce({ status: 201, data: {} });
    const mockSetTripDetails = vi.fn();
    const mockSetIsUploadingBanner = vi.fn();

    const { result } = renderHook(() =>
      useHandleBannerUpload("trip_123", mockSetTripDetails, mockSetIsUploadingBanner)
    );

    const file = new File(["data"], "banner.jpg", { type: "image/jpeg" });
    await act(async () => {
      await result.current.handleBannerUpload({ target: { files: [file] } });
    });

    expect(mockSetTripDetails).not.toHaveBeenCalled();
    expect(mockSetIsUploadingBanner).toHaveBeenCalledWith(false);
  });
});

describe("useHandleBannerDelete", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should return an object with handleBannerDelete function", () => {
    const { result } = renderHook(() =>
      useHandleBannerDelete(
        "trip_123",
        { bannerUrl: "https://example.com/banner.jpg", bannerId: "banner_1" },
        vi.fn(),
        vi.fn()
      )
    );
    expect(typeof result.current.handleBannerDelete).toBe("function");
  });

  it("should do nothing if no bannerUrl", async () => {
    const mockSetIsUploadingBanner = vi.fn();

    const { result } = renderHook(() =>
      useHandleBannerDelete(
        "trip_123",
        { bannerUrl: null, bannerId: null },
        vi.fn(),
        mockSetIsUploadingBanner
      )
    );

    await act(async () => {
      await result.current.handleBannerDelete();
    });

    expect(mockSetIsUploadingBanner).not.toHaveBeenCalled();
  });

  it("should handle successful banner delete", async () => {
    const mockRes = { status: 200 };
    api.delete.mockResolvedValueOnce(mockRes);
    const mockSetTripDetails = vi.fn((prev) => prev);
    const mockSetIsUploadingBanner = vi.fn();

    const { result } = renderHook(() =>
      useHandleBannerDelete(
        "trip_123",
        { bannerUrl: "https://example.com/banner.jpg", bannerId: "banner_1" },
        mockSetTripDetails,
        mockSetIsUploadingBanner
      )
    );

    await act(async () => {
      await result.current.handleBannerDelete();
    });

    expect(mockSetIsUploadingBanner).toHaveBeenCalledWith(true);
    // setTripDetails is called with a function (functional updater pattern)
    expect(mockSetTripDetails).toHaveBeenCalledWith(expect.any(Function));
    // Execute the functional updater to cover the spread assignment,
    // and verify it produces the expected merged details
    const updaterFn = mockSetTripDetails.mock.calls[0][0];
    const prevDetails = { bannerUrl: "old.jpg", bannerId: "old_banner" };
    const updated = updaterFn(prevDetails);
    expect(updated).toEqual({ ...prevDetails, bannerUrl: null, bannerId: null });
    expect(mockSetIsUploadingBanner).toHaveBeenCalledWith(false);
  });

  it("should handle delete errors gracefully", async () => {
    api.delete.mockRejectedValueOnce(new Error("Network error"));
    const mockSetIsUploadingBanner = vi.fn();

    const { result } = renderHook(() =>
      useHandleBannerDelete(
        "trip_123",
        { bannerUrl: "https://example.com/banner.jpg", bannerId: "banner_1" },
        vi.fn(),
        mockSetIsUploadingBanner
      )
    );

    await act(async () => {
      await result.current.handleBannerDelete();
    });

    expect(mockSetIsUploadingBanner).toHaveBeenCalledWith(false);
  });

  it("skips success handling when the delete response is not 200", async () => {
    api.delete.mockResolvedValueOnce({ status: 204 });
    const mockSetTripDetails = vi.fn();
    const mockSetIsUploadingBanner = vi.fn();

    const { result } = renderHook(() =>
      useHandleBannerDelete(
        "trip_123",
        { bannerUrl: "https://example.com/banner.jpg", bannerId: "banner_1" },
        mockSetTripDetails,
        mockSetIsUploadingBanner
      )
    );

    await act(async () => {
      await result.current.handleBannerDelete();
    });

    expect(mockSetTripDetails).not.toHaveBeenCalled();
    expect(mockSetIsUploadingBanner).toHaveBeenCalledWith(false);
  });
});