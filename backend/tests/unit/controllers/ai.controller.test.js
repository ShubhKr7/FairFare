// =============================================================================
// tests/unit/controllers/ai.controller.test.js
// -----------------------------------------------------------------------------
// TIER:   UNIT
// TARGET: controllers/ai.js
// Pure unit tests with mocked DB models and AI SDKs (no MongoDB connection).
// =============================================================================

import { jest, expect, describe, test, beforeEach } from "@jest/globals";

const mockGenerateContent = jest.fn();
const mockGetGenerativeModel = jest.fn(() => ({ generateContent: mockGenerateContent }));
const mockGroqCreate = jest.fn();

const mockUserFindById = jest.fn();
const mockUserUpdateOne = jest.fn();
const mockSnapshotFindOne = jest.fn();
const mockExpenseFind = jest.fn();
const mockGroupFind = jest.fn();

await jest.unstable_mockModule("@google/generative-ai", () => ({
  GoogleGenerativeAI: jest.fn(() => ({
    getGenerativeModel: mockGetGenerativeModel,
  })),
}));

await jest.unstable_mockModule("groq-sdk", () => ({
  default: jest.fn(() => ({
    chat: { completions: { create: mockGroqCreate } },
  })),
}));

await jest.unstable_mockModule("../../../models/schema.js", () => ({
  User: {
    findById: mockUserFindById,
    updateOne: mockUserUpdateOne,
  },
  UserFinancialSnapshot: {
    findOne: mockSnapshotFindOne,
  },
  Expense: {
    find: mockExpenseFind,
  },
  Group: {
    find: mockGroupFind,
  },
}));

const {
  askFairFareAI,
  parseExpensePrompt,
  buildSpendingHealth,
  invalidateAICache,
  MODELS,
  _resetModelState,
} = await import("../../../controllers/ai.js");

function makeRes() {
  return {
    _status: null,
    _body: null,
    status(code) {
      this._status = code;
      return this;
    },
    json(body) {
      if (this._status === null) this._status = 200;
      this._body = body;
      return this;
    },
  };
}

describe("AI Controller — Unit", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    _resetModelState();
  });

  describe("MODELS & invalidateAICache", () => {
    test("exports ordered list of Gemini fallback models", () => {
      expect(Array.isArray(MODELS)).toBe(true);
      expect(MODELS.length).toBeGreaterThanOrEqual(3);
      expect(MODELS[0]).toBe("gemini-2.5-flash-lite");
    });

    test("invalidateAICache runs cleanly for any userId", () => {
      expect(() => invalidateAICache("user-123")).not.toThrow();
    });
  });

  describe("buildSpendingHealth", () => {
    test("returns { available: false } for null/undefined analysis", () => {
      expect(buildSpendingHealth(null)).toEqual({ available: false });
      expect(buildSpendingHealth(undefined)).toEqual({ available: false });
    });

    test("flags overspent (>25%), recurring (>=8), and limits bigOnes to 5", () => {
      const result = buildSpendingHealth({
        periodDays: 14,
        avgDailySpend: 200,
        categories: [
          { name: "Coffee", deltaPct: 40, recent: 400, previous: 285, count: 15 },
          { name: "Dining", deltaPct: 60, recent: 1600, previous: 1000, count: 10 },
          { name: "Books", deltaPct: null, recent: 300, previous: 0, count: 2 },
        ],
        topExpenses: [
          { title: "E1", amount: 500 },
          { title: "E2", amount: 400 },
          { title: "E3", amount: 300 },
          { title: "E4", amount: 200 },
          { title: "E5", amount: 100 },
          { title: "E6", amount: 50 },
        ],
      });

      expect(result.available).toBe(true);
      expect(result.periodDays).toBe(14);
      expect(result.overspent.map((c) => c.category)).toEqual(["Dining", "Coffee"]);
      expect(result.recurring.map((c) => c.category)).toEqual(["Coffee", "Dining"]);
      expect(result.bigOnes).toHaveLength(5);
      expect(result.topExpense.title).toBe("E1");
    });
  });

  describe("askFairFareAI (mocked boundaries)", () => {
    test("returns 400 on blank query", async () => {
      const res = makeRes();
      await askFairFareAI({ body: { userId: "u1", query: "   " } }, res);
      expect(res._status).toBe(400);
    });

    test("returns 404 when user does not exist", async () => {
      mockUserFindById.mockReturnValueOnce({ select: () => Promise.resolve(null) });
      const res = makeRes();
      await askFairFareAI({ body: { userId: "u1", query: "Hi" } }, res);
      expect(res._status).toBe(404);
    });

    test("returns daily limit message when count >= 10 today", async () => {
      mockUserFindById.mockReturnValueOnce({
        select: () => Promise.resolve({ aiChatUsage: { count: 10, lastUsed: new Date() } }),
      });
      const res = makeRes();
      await askFairFareAI({ body: { userId: "u1", query: "Hi" } }, res);
      expect(res._status).toBe(200);
      expect(res._body.usageCount).toBe(10);
    });

    test("uses Groq, caches context, and updates usage count", async () => {
      mockUserFindById
        .mockReturnValueOnce({
          select: () => Promise.resolve({ username: "alice", aiChatUsage: { count: 2, lastUsed: new Date() } }),
        })
        .mockReturnValueOnce({
          select: () => ({ lean: () => Promise.resolve({ username: "alice" }) }),
        });
      mockSnapshotFindOne
        .mockReturnValueOnce({ select: () => ({ lean: () => Promise.resolve(null) }) })
        .mockReturnValueOnce({ lean: () => Promise.resolve(null) });
      mockGroqCreate.mockResolvedValueOnce({
        choices: [{ message: { content: "Spent ₹500" } }],
      });
      mockUserUpdateOne.mockResolvedValueOnce({});

      const res = makeRes();
      await askFairFareAI({ body: { userId: "u-unit-1", query: "My spending?" } }, res);
      expect(res._status).toBe(200);
      expect(res._body.answer).toBe("Spent ₹500");
      expect(res._body.usageCount).toBe(3);
      expect(res._body.modelUsed).toBe("llama-3.3-70b-versatile");
      expect(mockUserUpdateOne).toHaveBeenCalledTimes(1);
    });

    test("falls back from Groq to Gemini on empty Groq content", async () => {
      mockUserFindById.mockReturnValueOnce({
        select: () => Promise.resolve({ username: "bob", aiChatUsage: { count: 0 } }),
      });
      mockSnapshotFindOne.mockReturnValueOnce({
        select: () => ({ lean: () => Promise.resolve(null) }),
      });
      mockSnapshotFindOne.mockReturnValueOnce({
        lean: () => Promise.resolve(null),
      });
      mockUserFindById.mockReturnValueOnce({
        select: () => ({ lean: () => Promise.resolve({ username: "bob" }) }),
      });
      mockGroqCreate.mockResolvedValueOnce({ choices: [{ message: { content: null } }] });
      mockGenerateContent.mockResolvedValueOnce({ response: { text: () => "Gemini ok" } });
      mockUserUpdateOne.mockResolvedValueOnce({});

      const res = makeRes();
      await askFairFareAI({ body: { userId: "u-unit-2", query: "Hello" } }, res);
      expect(res._status).toBe(200);
      expect(res._body.answer).toBe("Gemini ok");
      expect(res._body.modelUsed).toBe("gemini-2.5-flash");
    });

    test("returns 429 when Groq and both Gemini fallback models hit quota", async () => {
      mockUserFindById.mockReturnValueOnce({
        select: () => Promise.resolve({ username: "carol", aiChatUsage: { count: 0 } }),
      });
      mockSnapshotFindOne
        .mockReturnValueOnce({ select: () => ({ lean: () => Promise.resolve(null) }) })
        .mockReturnValueOnce({ lean: () => Promise.resolve(null) });
      mockUserFindById.mockReturnValueOnce({
        select: () => ({ lean: () => Promise.resolve({ username: "carol" }) }),
      });

      const quotaErr = Object.assign(new Error("quota exceeded"), { status: 429 });
      mockGroqCreate.mockRejectedValueOnce(quotaErr);
      mockGenerateContent.mockRejectedValue(quotaErr);

      const res = makeRes();
      await askFairFareAI({ body: { userId: "u-unit-3", query: "Quota test" } }, res);
      expect(res._status).toBe(429);
    });
  });

  describe("parseExpensePrompt (mocked boundaries)", () => {
    test("returns 400 when prompt and text are absent", async () => {
      const res = makeRes();
      await parseExpensePrompt({ body: {} }, res);
      expect(res._status).toBe(400);
    });

    test("parses valid JSON in personal context without querying groups", async () => {
      mockGenerateContent.mockResolvedValueOnce({
        response: { text: () => '{"amount": 120, "title": "Metro"}' },
      });
      const res = makeRes();
      await parseExpensePrompt({ body: { prompt: "Metro 120", context: "personal" } }, res);
      expect(res._status).toBe(200);
      expect(res._body).toEqual({ amount: 120, title: "Metro" });
      expect(mockGroupFind).not.toHaveBeenCalled();
    });

    test("retries across models on 429/503/404 and succeeds", async () => {
      mockGenerateContent
        .mockRejectedValueOnce(Object.assign(new Error("rate limit"), { status: 429 }))
        .mockRejectedValueOnce(Object.assign(new Error("unavailable"), { status: 503 }))
        .mockRejectedValueOnce(Object.assign(new Error("not found"), { status: 404 }))
        .mockResolvedValueOnce({ response: { text: () => '{"amount": 45, "title": "Chai"}' } });

      const res = makeRes();
      await parseExpensePrompt({ body: { text: "Chai 45" } }, res);
      expect(res._status).toBe(200);
      expect(res._body).toEqual({ amount: 45, title: "Chai" });
    });

    test("returns 503 on non-retryable error without retrying all models", async () => {
      mockGenerateContent.mockRejectedValueOnce(new Error("Bad API key"));
      const res = makeRes();
      await parseExpensePrompt({ body: { text: "Coffee 100" } }, res);
      expect(res._status).toBe(503);
      expect(mockGenerateContent).toHaveBeenCalledTimes(1);
    });

    test("returns 500 when req.body is missing", async () => {
      const res = makeRes();
      await parseExpensePrompt({}, res);
      expect(res._status).toBe(500);
    });
  });
});
