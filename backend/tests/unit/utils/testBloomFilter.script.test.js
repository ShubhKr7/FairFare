// =============================================================================
// tests/unit/utils/testBloomFilter.script.test.js
// -----------------------------------------------------------------------------
// TIER:   UNIT
// TARGET: utils/testBloomFilter.js (the standalone `node utils/testBloomFilter.js` script)
//
// WHY THIS FILE EXISTS
//   testBloomFilter.js is a self-contained assertion script: it builds a
//   BloomFilter, proves zero false negatives, bounds the false-positive rate,
//   checks edge cases (empty/null/undefined, number coercion), and verifies
//   clear(). It uses node:assert, so any failure THROWS. To make it count
//   toward coverage we import (execute) it in-process here rather than
//   shell out. If the script's assertions ever fail, this test fails too.
//
// MOCKING STRATEGY
//   The script imports bloomFilter.js, which statically imports
//   ../models/schema.js (mongoose-backed models). To avoid pulling the real
//   mongoose model graph into the unit test, we mock schema.js BEFORE the
//   dynamic import, exactly as bloomFilter.test.js does.
// =============================================================================

import { jest, expect, describe, test, beforeAll } from "@jest/globals";

// Prevent the script's console.log output from spamming the Jest reporter.
beforeAll(() => {
  jest.spyOn(console, "log").mockImplementation(() => {});
});

// Mock the model so the script's transitive import of bloomFilter.js never
// touches a real (mongoose-backed) model.
await jest.unstable_mockModule("../../../models/schema.js", () => ({
  User: { find: jest.fn() },
}));

describe("utils/testBloomFilter.js (standalone script)", () => {
  test("runs top-to-bottom without throwing", async () => {
    // Top-level `assert.strictEqual` calls throw when an invariant breaks.
    // Importing executes the whole script; an error here means the script
    // would also fail when run directly via `node utils/testBloomFilter.js`.
    await expect(
      import("../../../utils/testBloomFilter.js")
    ).resolves.toBeDefined();
  });
});
