// =============================================================================
// tests/unit/utils/cloudinaryImage.test.js
// -----------------------------------------------------------------------------
// TIER:   UNIT
// TARGET: utils/cloudinaryImage.js  (resolveImagePublicId, deleteCloudinaryImage)
//
// WHY THIS FILE EXISTS
//   deleteCloudinaryImage is a fire-and-forget cleanup helper: it must NEVER
//   reject (a cleanup failure must not break expense deletion), and it must
//   resolve the Cloudinary public_id from either the stored imageId or a
//   legacy secure_url. Both properties are pinned down here.
//
// MOCKING STRATEGY
//   config/cloudinary.js is replaced with a mock whose uploader.destroy is a
//   jest.fn() we control per-test, so no real Cloudinary API call is ever
//   made.
//
// WHAT THIS FILE COVERS
//   resolveImagePublicId:
//   - prefers the stored imageId over any URL
//   - parses legacy secure_urls (with and without a v<prefix>/ version)
//   - returns null + warns for marker-less Cloudinary URLs and URLs whose
//     marker tail normalizes to empty
//   - returns null (silently) for non-Cloudinary / absent URLs
//   deleteCloudinaryImage:
//   - no-op for undefined/empty expense shapes
//   - destroys the resolved public_id and logs success (default + custom label)
//   - swallows destroy failures (logs a warning, still resolves)
// =============================================================================

import { jest, expect, describe, test, beforeEach } from "@jest/globals";

const mockDestroy = jest.fn();

await jest.unstable_mockModule("../../../config/cloudinary.js", () => ({
  default: { uploader: { destroy: mockDestroy } },
}));

const { resolveImagePublicId, deleteCloudinaryImage } = await import(
  "../../../utils/cloudinaryImage.js"
);

describe("resolveImagePublicId", () => {
  beforeEach(() => {
    jest.spyOn(console, "warn").mockImplementation(() => {});
  });

  test("prefers the stored imageId over any URL", () => {
    expect(
      resolveImagePublicId(
        "img-1",
        "https://res.cloudinary.com/demo/image/upload/v1700000000/other/img.jpg"
      )
    ).toBe("img-1");
    expect(resolveImagePublicId("img-1", null)).toBe("img-1");
  });

  test("strips the v<prefix>/ version and .ext delivery suffix from legacy URLs", () => {
    expect(
      resolveImagePublicId(
        null,
        "https://res.cloudinary.com/demo/image/upload/v1700000000/abc/xyz.jpg"
      )
    ).toBe("abc/xyz");
  });

  test("parses legacy URLs that carry no version component", () => {
    expect(
      resolveImagePublicId(null, "https://res.cloudinary.com/demo/image/upload/sub/img.png")
    ).toBe("sub/img");
  });

  test("returns null and warns for Cloudinary URLs without the /image/upload/ marker", () => {
    const warnSpy = jest.spyOn(console, "warn").mockImplementation(() => {});
    const url = "https://res.cloudinary.com/demo/image/fetch/https%3A%2F%2Fexample.com";
    expect(resolveImagePublicId(null, url)).toBeNull();
    expect(warnSpy).toHaveBeenCalledWith(
      expect.stringContaining("Could not resolve Cloudinary public_id from URL:"),
      url
    );
  });

  test("returns null and warns when the marker tail normalizes to empty", () => {
    const warnSpy = jest.spyOn(console, "warn").mockImplementation(() => {});
    // Tail is empty -> withoutExtension is "" -> "withoutExtension || null".
    const url = "https://res.cloudinary.com/demo/image/upload/";
    expect(resolveImagePublicId(null, url)).toBeNull();
    expect(warnSpy).toHaveBeenCalledWith(
      expect.stringContaining("Could not resolve Cloudinary public_id from URL:"),
      url
    );
  });

  test("returns null without warning for non-Cloudinary or absent URLs", () => {
    const warnSpy = jest.spyOn(console, "warn").mockImplementation(() => {});
    expect(resolveImagePublicId(null, "https://example.com/img.jpg")).toBeNull();
    expect(resolveImagePublicId(undefined, undefined)).toBeNull();
    expect(resolveImagePublicId(null, null)).toBeNull();
    expect(warnSpy).not.toHaveBeenCalled();
  });
});

describe("deleteCloudinaryImage", () => {
  beforeEach(() => {
    mockDestroy.mockReset();
    mockDestroy.mockResolvedValue({});
    jest.spyOn(console, "log").mockImplementation(() => {});
    jest.spyOn(console, "warn").mockImplementation(() => {});
  });

  test("is a no-op when expense is undefined or has no image fields", async () => {
    await expect(deleteCloudinaryImage(undefined)).resolves.toBeUndefined();
    await expect(deleteCloudinaryImage({})).resolves.toBeUndefined();
    await expect(deleteCloudinaryImage({ imageUrl: "https://example.com/a.png" })).resolves.toBeUndefined();
    expect(mockDestroy).not.toHaveBeenCalled();
  });

  test("destroys the image using the stored imageId and logs success with a custom label", async () => {
    await deleteCloudinaryImage({ imageId: "group/abc.jpg", imageUrl: "https://x" }, "group expense");
    expect(mockDestroy).toHaveBeenCalledWith("group/abc.jpg");
    expect(console.log).toHaveBeenCalledWith(
      "Deleted group expense image from Cloudinary:",
      "group/abc.jpg"
    );
  });

  test("uses the default label when none is provided", async () => {
    await deleteCloudinaryImage({ imageId: "abc" });
    expect(console.log).toHaveBeenCalledWith(
      "Deleted expense image from Cloudinary:",
      "abc"
    );
  });

  test("resolves the public_id from a legacy imageUrl when imageId is absent", async () => {
    await deleteCloudinaryImage({
      imageUrl: "https://res.cloudinary.com/demo/image/upload/v1700000000/abc/xyz.jpg",
    });
    expect(mockDestroy).toHaveBeenCalledWith("abc/xyz");
  });

  test("swallows destroy failures: logs a warning and still resolves", async () => {
    mockDestroy.mockRejectedValueOnce(new Error("404 not found"));
    await expect(deleteCloudinaryImage({ imageId: "gone" }, "group expense")).resolves.toBeUndefined();
    expect(console.warn).toHaveBeenCalledWith(
      "Failed to delete group expense image from Cloudinary:",
      "404 not found"
    );
  });
});
