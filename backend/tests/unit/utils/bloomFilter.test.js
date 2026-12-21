// =============================================================================
// tests/unit/utils/bloomFilter.test.js
// -----------------------------------------------------------------------------
// TIER:   UNIT
// TARGET: utils/bloomFilter.js  (BloomFilter class + initBloomFilter)
//
// WHY THIS FILE EXISTS
//   The BloomFilter class is pure, deterministic, and free of external
//   dependencies (no DB, no network, no env vars) — the safest place to prove
//   the Jest harness works. initBloomFilter() is the one part that touches
//   MongoDB via User.find; we isolate it by mocking ../models/schema.js so no
//   real DB connection is needed.
//
// MOCKING STRATEGY
//   jest.unstable_mockModule("../../../models/schema.js", ...) replaces the
//   model with a User whose find() is a jest.fn() we control per-test, then we
//   DYNAMICALLY import bloomFilter.js so it binds to the mocked User. The mock
//   MUST be registered before the dynamic import (a static import would be
//   hoisted and load the real module first), which is why this file uses
//   top-level dynamic imports rather than static ones.
//
// WHAT THIS FILE COVERS
//   - Constructor math (m, k) for the given n/p.
//   - Zero false negatives + a bounded false-positive rate.
//   - Edge cases: falsy keys, type coercion, object keys.
//   - clear() resets state.
//   - Deterministic index generation (including the negative-hash wrap branch).
//   - initBloomFilter(): success, self-test warning, self-test throw, and a
//     failed DB query.
//
// utils/testBloomFilter.js (the standalone node script) is covered separately
// in tests/unit/utils/testBloomFilter.script.test.js.
// =============================================================================

import { jest, expect, describe, test, beforeEach } from "@jest/globals";

// --- Mock the model BEFORE importing the module under test ------------------
const mockFind = jest.fn();
await jest.unstable_mockModule("../../../models/schema.js", () => ({
  User: { find: mockFind },
}));

const { BloomFilter, initBloomFilter, bloomFilter, fnv1a } = await import(
  "../../../utils/bloomFilter.js"
);

// ---------------------------------------------------------------------------
describe("BloomFilter (class)", () => {
  test("constructor math: m=9586, k=7 for n=1000, p=0.01", () => {
    const f = new BloomFilter(1000, 0.01);
    expect(f.m).toBe(9586);
    expect(f.k).toBe(7);
  });

  test("add then test returns true", () => {
    const f = new BloomFilter(1000, 0.01);
    f.add("alice");
    expect(f.test("alice")).toBe(true);
  });

  test("_getIndices wraps a negative intermediate hash back into range", () => {
    // 'k20' produces a negative (h1 + imul(i,h2)) % m at i=5 for this config,
    // exercising the `idx + this.m` wrap so every index stays in [0, m).
    const f = new BloomFilter(1000, 0.01);
    f.add("k20");
    expect(f.test("k20")).toBe(true);
    expect(f._getIndices("k20").every((i) => i >= 0 && i < f.m)).toBe(true);
  });

  test("constructor falls back to defaults when no arguments are passed", () => {
    const f = new BloomFilter();
    // Defaults: expectedElements=100000, falsePositiveRate=0.01.
    expect(f.m).toBe(958506);
    expect(f.k).toBe(7);
    expect(f.n).toBe(100000);
    expect(f.p).toBe(0.01);
  });

  test("constructor falls back to the default p when only n is passed", () => {
    const f = new BloomFilter(5);
    // Only the first arg is explicit; p uses its default of 0.01.
    expect(f.n).toBe(5);
    expect(f.p).toBe(0.01);
  });
});

describe("fnv1a (module helper)", () => {
  test("uses the default seed (0) when the seed argument is omitted", () => {
    // Both internal call sites in _getIndices pass an explicit seed; this
    // one-arg call exercises the `seed = 0` default-parameter branch.
    expect(fnv1a("abc")).toBe(fnv1a("abc", 0));
  });

  test("produces distinct, deterministic 32-bit unsigned hashes", () => {
    const a = fnv1a("abc", 0);
    const b = fnv1a("abc", 1);
    expect(a).toBe(fnv1a("abc", 0)); // deterministic
    expect(a).not.toBe(b); // different seed -> different hash
    expect(a >>> 0).toBe(a); // 32-bit unsigned
    expect(b >>> 0).toBe(b);
  });
});

describe("BloomFilter edge cases (falsy inputs and invalid types)", () => {
  test("test() returns false for falsy keys that were never added", () => {
    const f = new BloomFilter(1000, 0.01);
    expect(f.test(undefined)).toBe(false);
    expect(f.test(null)).toBe(false);
    expect(f.test("")).toBe(false);
    expect(f.test(0)).toBe(false);
    expect(f.test(false)).toBe(false);
  });

  test("add() silently ignores falsy keys and does not increment count", () => {
    const f = new BloomFilter(1000, 0.01);
    f.add(undefined);
    f.add(null);
    f.add("");
    f.add(0);
    f.add(false);
    expect(f.count).toBe(0);
    expect(f.test(undefined)).toBe(false);
    expect(f.test(null)).toBe(false);
    expect(f.test("")).toBe(false);
    expect(f.test(0)).toBe(false);
    expect(f.test(false)).toBe(false);
  });

  test("object keys are coerced via String() and round-trip correctly", () => {
    const f = new BloomFilter(1000, 0.01);
    f.add({ a: 1 });
    expect(f.test({ a: 1 })).toBe(true);
    expect(f.test("[object Object]")).toBe(true);
  });

  test("number and string keys are treated as equivalent", () => {
    const f = new BloomFilter(1000, 0.01);
    f.add(123);
    expect(f.test(123)).toBe(true);
    expect(f.test("123")).toBe(true);
  });
});

describe("BloomFilter correctness", () => {
  const N = 1000;
  const SEEN = Array.from({ length: N }, (_, i) => `user_${i}`);
  const UNSEEN = Array.from({ length: 20000 }, (_, i) => `unseen_${i + N}`);

  let filter;
  beforeEach(() => {
    filter = new BloomFilter(N, 0.01);
    for (const key of SEEN) filter.add(key);
  });

  test("zero false negatives: every added key tests true", () => {
    for (const key of SEEN) {
      expect(filter.test(key)).toBe(true);
    }
    expect(filter.count).toBe(N);
  });

  test("false-positive rate stays under threshold for never-added keys", () => {
    // Empirically ~0.0091 for this config; 0.05 gives 5x headroom so the test
    // stays non-flaky while still catching a broken implementation.
    let falsePositives = 0;
    for (const key of UNSEEN) {
      if (filter.test(key)) falsePositives++;
    }
    expect(falsePositives / UNSEEN.length).toBeLessThanOrEqual(0.05);
  });

  test("clear() resets the filter to a fresh state", () => {
    expect(filter.count).toBe(N);
    filter.clear();
    expect(filter.count).toBe(0);
    expect(filter.test("user_0")).toBe(false);
    expect(filter.test("user_999")).toBe(false);
    expect(filter.test("unseen_0")).toBe(false);
  });

  test("index generation is deterministic across independent instances", () => {
    const other = new BloomFilter(N, 0.01);
    const key = "user_42";
    expect(other._getIndices(key)).toEqual(filter._getIndices(key));
    expect(filter._getIndices(key)).toEqual(filter._getIndices(key));
  });
});

// ---------------------------------------------------------------------------
describe("initBloomFilter", () => {
  const SAMPLES = ["john_doe", "jane_smith", "alex_123"];

  // A prototype `test` spy is fault-injected in two of these tests. Restore it
  // in afterEach (not at the end of each test body) so a failing assertion can
  // never leak the spy into the next test.
  let testSpy;

  beforeEach(() => {
    bloomFilter.clear();
    mockFind.mockReset();
    jest.spyOn(console, "log").mockImplementation(() => {});
    jest.spyOn(console, "warn").mockImplementation(() => {});
    jest.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    if (testSpy) {
      testSpy.mockRestore();
      testSpy = undefined;
    }
  });

  // User.find returns a query; .lean() is what actually resolves.
  const findResolving = (users) =>
    mockFind.mockReturnValue({ lean: jest.fn().mockResolvedValue(users) });

  test("loads and trims usernames from the DB into the global filter", async () => {
    findResolving([
      { username: "alice" },
      { username: "  bob  " }, // trimmed
      { username: null }, // skipped (falsy)
      {}, // skipped (no username)
    ]);
    await initBloomFilter();
    expect(mockFind).toHaveBeenCalledWith({}, "username");
    expect(bloomFilter.count).toBe(2);
    expect(bloomFilter.test("alice")).toBe(true);
    expect(bloomFilter.test("bob")).toBe(true);
    expect(console.log).toHaveBeenCalledWith(
      expect.stringContaining("Initialized successfully with 2 usernames.")
    );
  });

  test("logs a self-test warning when the probe name false-positives", async () => {
    // Fault-inject: make every test() read "present" so the probe is a FP.
    testSpy = jest
      .spyOn(BloomFilter.prototype, "test")
      .mockImplementation(() => true);
    findResolving([]);
    await initBloomFilter();
    expect(console.warn).toHaveBeenCalledWith(
      expect.stringContaining("False positive on 'completely_random_unused_name'")
    );
  });

  test("logs a self-test error when a sample username is missing (throw path)", async () => {
    // Fault-inject: john_doe reads "absent" -> the self-test throws and is
    // caught, logging the failure. The function still proceeds to the DB step.
    testSpy = jest
      .spyOn(BloomFilter.prototype, "test")
      .mockImplementation((key) => key !== "john_doe");
    findResolving([]);
    await initBloomFilter();
    // console.error is called with (message, error) — match both args.
    expect(console.error).toHaveBeenCalledWith(
      expect.stringContaining("Self-test health check failed:"),
      expect.any(Error)
    );
    expect(bloomFilter.count).toBe(0);
  });

  test("logs an error and leaves the filter empty when the DB query fails", async () => {
    mockFind.mockReturnValue({
      lean: jest.fn().mockRejectedValue(new Error("db down")),
    });
    await initBloomFilter();
    // console.error is called with (message, error) — match both args.
    expect(console.error).toHaveBeenCalledWith(
      expect.stringContaining("Failed to initialize Bloom Filter:"),
      expect.any(Error)
    );
    expect(bloomFilter.count).toBe(0);
  });
});
