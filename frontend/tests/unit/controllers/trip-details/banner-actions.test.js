// @vitest-environment jsdom

// =============================================================================
// frontend/tests/unit/controllers/trip-details/banner-actions.test.js
// -----------------------------------------------------------------------------
// Unit tests for the banner actions controllers
// =============================================================================

import { describe, it, expect, vi, beforeEach } from "vitest";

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

import {
  useHandleBannerUpload,
  useHandleBannerDelete,
} from "../../../../src/controllers/trip-details/banner-actions";

describe("useHandleBannerUpload", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should return an object with handleBannerUpload function", () => {
    const { handleBannerUpload } = useHandleBannerUpload("trip_123", vi.fn(), vi.fn());
    expect(typeof handleBannerUpload).toBe("function");
  });

  it("should reject non-image files", async () => {
    const mockSetIsUploadingBanner = vi.fn();
    mockSetIsUploadingBanner.mockReturnValue();
    const { handleBannerUpload } = useHandleBannerUpload(
      "trip_123",
      vi.fn(),
      mockSetIsUploadingBanner
    );

    await handleBannerUpload({
      target: {
        files: [new File(["data"], "text.txt", { type: "text/plain" })],
      },
    });

    expect(mockSetIsUploadingBanner).not.toHaveBeenCalled();
  });

  it("should accept valid image files", async () => {
    const mockRes = { status: 200, data: { group: { bannerUrl: "https://example.com/banner.jpg", bannerId: "banner_1" } } };
    api.put.mockResolvedValueOnce(mockRes);
    const mockSetTripDetails = vi.fn();
    const mockSetIsUploadingBanner = vi.fn();

    const { handleBannerUpload } = useHandleBannerUpload(
      "trip_123",
      mockSetTripDetails,
      mockSetIsUploadingBanner
    );

    const file = new File(["data"], "banner.jpg", { type: "image/jpeg" });
    const event = {
      target: { files: [file] },
    };

    await handleBannerUpload(event);

    expect(mockSetIsUploadingBanner).toHaveBeenCalledWith(true);
    expect(mockSetTripDetails).toHaveBeenCalled();
    expect(mockSetIsUploadingBanner).toHaveBeenCalledWith(false);
  });

  it("should handle upload errors gracefully", async () => {
    api.put.mockRejectedValueOnce(new Error("Network error"));
    const mockSetIsUploadingBanner = vi.fn();

    const { handleBannerUpload } = useHandleBannerUpload(
      "trip_123",
      vi.fn(),
      mockSetIsUploadingBanner
    );

    const file = new File(["data"], "banner.jpg", { type: "image/jpeg" });
    const event = {
      target: { files: [file] },
    };

    await handleBannerUpload(event);

    expect(mockSetIsUploadingBanner).toHaveBeenCalledWith(false);
  });
});

describe("useHandleBannerDelete", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should return an object with handleBannerDelete function", () => {
    const { handleBannerDelete } = useHandleBannerDelete(
      "trip_123",
      { bannerUrl: "https://example.com/banner.jpg", bannerId: "banner_1" },
      vi.fn(),
      vi.fn()
    );
    expect(typeof handleBannerDelete).toBe("function");
  });

  it("should do nothing if no bannerUrl", async () => {
    const mockSetIsUploadingBanner = vi.fn();

    const { handleBannerDelete } = useHandleBannerDelete(
      "trip_123",
      { bannerUrl: null, bannerId: null },
      vi.fn(),
      mockSetIsUploadingBanner
    );

    await handleBannerDelete();

    expect(mockSetIsUploadingBanner).not.toHaveBeenCalled();
  });

  it("should handle successful banner delete", async () => {
    const mockRes = { status: 200 };
    api.delete.mockResolvedValueOnce(mockRes);
    const mockSetTripDetails = vi.fn();
    const mockSetIsUploadingBanner = vi.fn();

    const { handleBannerDelete } = useHandleBannerDelete(
      "trip_123",
      { bannerUrl: "https://example.com/banner.jpg", bannerId: "banner_1" },
      mockSetTripDetails,
      mockSetIsUploadingBanner
    );

    await handleBannerDelete();

    expect(mockSetIsUploadingBanner).toHaveBeenCalledWith(true);
    expect(mockSetTripDetails).toHaveBeenCalledWith({ bannerUrl: null, bannerId: null });
    expect(mockSetIsUploadingBanner).toHaveBeenCalledWith(false);
  });

  it("should handle delete errors gracefully", async () => {
    api.delete.mockRejectedValueOnce(new Error("Network error"));
    const mockSetIsUploadingBanner = vi.fn();

    const { handleBannerDelete } = useHandleBannerDelete(
      "trip_123",
      { bannerUrl: "https://example.com/banner.jpg", bannerId: "banner_1" },
      vi.fn(),
      mockSetIsUploadingBanner
    );

    await handleBannerDelete();

    expect(mockSetIsUploadingBanner).toHaveBeenCalledWith(false);
  });
});