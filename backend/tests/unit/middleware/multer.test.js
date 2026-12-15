// =============================================================================
// tests/unit/middleware/multer.test.js
// -----------------------------------------------------------------------------
// TIER:   UNIT
// TARGET: middleware/multer.js  (the `upload` middleware factory)
//
// WHY THIS FILE EXISTS
//   multer.js builds a multer instance with memory storage, a 5MB file-size
//   cap, and an image-only fileFilter. The fileFilter is a callback that
//   rejects non-image uploads, so its two branches (image passes, non-image
//   rejects) are the only behavior worth pinning down.
//
//   We test it by mocking the `multer` module and capturing the options the
//   file passes to it, then calling the captured `fileFilter` directly with
//   fake file objects. No real HTTP or file I/O is needed.
//
// WHAT THIS FILE CONTAINS
//   - multer() called with memoryStorage output as its storage
//   - limits.fileSize pinned to 5MB
//   - fileFilter accepts image/* mimetypes            -> cb(null, true)
//   - fileFilter rejects non-image mimetypes          -> cb(Error, false)
//
// MOCKING STRATEGY
//   - multer: default export is a jest.fn() that records its options and
//     returns a fake middleware; memoryStorage is a jest.fn() returning a
//     sentinel so we can assert the storage wiring.
//
// ESM NOTE: package.json has "type":"module", so Jest runs this file in its
// ESM runtime. Use the ESM-native API (jest.unstable_mockModule) like the
// other tests in this repo.
// =============================================================================

import { jest, expect, describe, test } from "@jest/globals";

const storageSentinel = { __isMemoryStorage: true };
const uploadSentinel = { __isUpload: true };

const multerMock = jest.fn(() => uploadSentinel);
const memoryStorageMock = jest.fn(() => storageSentinel);

await jest.unstable_mockModule("multer", () => ({
  default: multerMock,
  memoryStorage: memoryStorageMock,
}));

const upload = (await import("../../../middleware/multer.js")).default;

// The options multer.js handed to multer(), captured at import time.
// NOTE: jest.config.cjs sets clearMocks: true, which wipes mock.calls before
// every test, so call counts are asserted at module scope (below) and never
// inside a test body.
const { storage, limits, fileFilter } = multerMock.mock.calls[0][0];
const multerCallCount = multerMock.mock.calls.length;
const memoryStorageCallCount = memoryStorageMock.mock.calls.length;

const invokeFilter = (mimetype) =>
  new Promise((resolve, reject) =>
    fileFilter({}, { mimetype }, (err, accept) => (err ? reject(err) : resolve(accept)))
  );

describe("multer upload middleware", () => {
  test("exports the configured upload instance", () => {
    expect(upload).toBe(uploadSentinel);
    expect(multerCallCount).toBe(1);
  });

  test("uses memory storage, not disk", () => {
    expect(memoryStorageCallCount).toBe(1);
    expect(storage).toBe(storageSentinel);
  });

  test("caps uploads at 5MB", () => {
    expect(limits).toEqual({ fileSize: 5 * 1024 * 1024 });
  });

  test("fileFilter accepts image mimetypes", async () => {
    for (const type of ["image/png", "image/jpeg", "image/webp"]) {
      await expect(invokeFilter(type)).resolves.toBe(true);
    }
  });

  test("fileFilter rejects non-image mimetypes with an error", async () => {
    await expect(invokeFilter("application/pdf")).rejects.toThrow(
      "Only image files allowed"
    );
    await expect(invokeFilter("text/plain")).rejects.toThrow(
      "Only image files allowed"
    );
  });
});
