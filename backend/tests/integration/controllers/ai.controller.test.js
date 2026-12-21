// =============================================================================
// tests/integration/controllers/ai.controller.test.js
// -----------------------------------------------------------------------------
// TIER:   INTEGRATION
// TARGET: controllers/ai.js
// =============================================================================

import { jest, expect, describe, test, beforeEach, afterEach, beforeAll, afterAll } from "@jest/globals";
import { connectTestDb, clearDb, disconnectTestDb } from "../../../helpers/db.js";
import { User, UserFinancialSnapshot, Expense, Group } from "../../../models/schema.js";
import mongoose from "mongoose";

// Mock @google/generative-ai and groq-sdk
const mockGenerateContent = jest.fn();
const mockGetGenerativeModel = jest.fn(() => ({
  generateContent: mockGenerateContent,
}));

const mockGroqCreate = jest.fn();

jest.unstable_mockModule("@google/generative-ai", () => ({
  GoogleGenerativeAI: jest.fn(() => ({
    getGenerativeModel: mockGetGenerativeModel,
  })),
}));

jest.unstable_mockModule("groq-sdk", () => ({
  default: jest.fn(() => ({
    chat: {
      completions: {
        create: mockGroqCreate,
      },
    },
  })),
}));

const {
  askFairFareAI,
  parseExpensePrompt,
  buildSpendingHealth,
  invalidateAICache,
  MODELS,
  _resetModelState,
} = await import("../../../controllers/ai.js");

describe("AI Controller — Integration", () => {
  beforeAll(async () => {
    await connectTestDb();
  }, 60000);

  beforeEach(async () => {
    await clearDb();
    jest.clearAllMocks();
    if (_resetModelState) _resetModelState();
  });

  afterAll(async () => {
    await disconnectTestDb();
  });

  function makeRes() {
    return {
      _status: null,
      _body: null,
      status(code) {
        this._status = code;
        return this;
      },
      // Express defaults to 200 when status() is never called before json()
      json(body) {
        if (this._status === null) this._status = 200;
        this._body = body;
        return this;
      },
    };
  }

  describe("buildSpendingHealth", () => {
    test("returns { available: false } when analysis is null", () => {
      expect(buildSpendingHealth(null)).toEqual({ available: false });
    });

    test("builds health metrics correctly", () => {
      const analysis = {
        periodDays: 30,
        avgDailySpend: 150,
        categories: [
          { name: "Food", deltaPct: 30, recent: 1000, previous: 700, count: 9 },
          { name: "Transport", deltaPct: 10, recent: 500, previous: 450, count: 4 },
        ],
        topExpenses: [{ title: "Laptop", amount: 50000 }],
      };
      const health = buildSpendingHealth(analysis);
      expect(health.available).toBe(true);
      expect(health.overspent).toHaveLength(1);
      expect(health.overspent[0].category).toBe("Food");
      expect(health.recurring).toHaveLength(1);
      expect(health.recurring[0].category).toBe("Food");
      expect(health.bigOnes).toHaveLength(1);
      expect(health.topExpense.title).toBe("Laptop");
    });

    test("sorts multiple overspent and recurring categories and handles missing fields", () => {
      const analysis = {
        categories: [
          { name: "Food", deltaPct: 30, recent: 1000, previous: 700, count: 9 },
          { name: "Travel", deltaPct: 80, recent: 1800, previous: 1000, count: 12 },
          { name: "Shopping", deltaPct: 50, recent: 900, previous: 600, count: 8 },
        ],
      };
      const health = buildSpendingHealth(analysis);
      expect(health.overspent.map((c) => c.category)).toEqual(["Travel", "Shopping", "Food"]);
      expect(health.recurring.map((c) => c.category)).toEqual(["Travel", "Food", "Shopping"]);
      expect(health.topExpense).toBeNull();
      expect(health.periodDays).toBe(30);
      expect(health.avgDailySpend).toBe(0);

      const empty = buildSpendingHealth({});
      expect(empty.categories).toEqual([]);
      expect(empty.bigOnes).toEqual([]);
    });
  });

  describe("askFairFareAI", () => {
    test("returns 400 if query is missing or empty", async () => {
      const res = makeRes();
      await askFairFareAI({ body: { query: "" } }, res);
      expect(res._status).toBe(400);
      expect(res._body.answer).toMatch(/Saying nothing is still saying something/i);
    });

    test("returns 404 if user not found", async () => {
      const res = makeRes();
      await askFairFareAI({ body: { userId: new mongoose.Types.ObjectId().toString(), query: "Hello" } }, res);
      expect(res._status).toBe(404);
      expect(res._body.answer).toBe("User not found.");
    });

    test("returns limit reached if dailyCount >= 10", async () => {
      const user = await User.create({
        username: "testuser",
        email: "test@example.com",
        password: "Password123!",
        aiChatUsage: { count: 10, lastUsed: new Date() },
      });
      const res = makeRes();
      await askFairFareAI({ body: { userId: user._id.toString(), query: "Hello" } }, res);
      expect(res._status).toBe(200);
      expect(res._body.answer).toMatch(/Daily AI query limit reached/i);
    });

    test("intercepts vague group query when groups exist", async () => {
      const user = await User.create({
        username: "testuser",
        email: "test@example.com",
        password: "Password123!",
        aiChatUsage: { count: 0 },
      });
      await UserFinancialSnapshot.create({
        userId: user._id,
        groups: [{ groupId: new mongoose.Types.ObjectId(), groupName: "Goa Trip" }],
      });
      const res = makeRes();
      await askFairFareAI({ body: { userId: user._id.toString(), query: "How are my group expenses?" } }, res);
      expect(res._status).toBe(200);
      expect(res._body.answer).toMatch(/To give you a detailed breakdown, could you please specify which group/i);
    });

    test("successfully answers prompt using Groq AI and increments usage", async () => {
      const user = await User.create({
        username: "testuser",
        email: "test@example.com",
        password: "Password123!",
        aiChatUsage: { count: 0 },
      });
      mockGroqCreate.mockResolvedValueOnce({
        choices: [{ message: { content: "## Hello\nYour spending is great." } }],
      });

      const res = makeRes();
      await askFairFareAI({ body: { userId: user._id.toString(), query: "How much did I spend?" } }, res);
      expect(res._status).toBe(200);
      expect(res._body.answer).toBe("## Hello\nYour spending is great.");
      expect(res._body.usageCount).toBe(1);
      expect(res._body.modelUsed).toBe("llama-3.3-70b-versatile");

      const updatedUser = await User.findById(user._id);
      expect(updatedUser.aiChatUsage.count).toBe(1);
    });

    test("handles Groq error and falls back to Gemini successfully", async () => {
      const user = await User.create({
        username: "testuser",
        email: "test@example.com",
        password: "Password123!",
        aiChatUsage: { count: 0 },
      });
      // Groq fails
      mockGroqCreate.mockRejectedValueOnce(new Error("Groq down"));
      // Gemini succeeds
      mockGenerateContent.mockResolvedValueOnce({
        response: { text: () => "## Gemini Answer" },
      });

      const res = makeRes();
      await askFairFareAI({ body: { userId: user._id.toString(), query: "How much did I spend?" } }, res);
      expect(res._status).toBe(200);
      expect(res._body.answer).toBe("## Gemini Answer");
      expect(res._body.modelUsed).toBe("gemini-2.5-flash");
    });

    test("returns 429 quota error if AI quota exceeded on all models", async () => {
      const user = await User.create({
        username: "testuser",
        email: "test@example.com",
        password: "Password123!",
        aiChatUsage: { count: 0 },
      });
      const quotaErr = new Error("quota exceeded");
      quotaErr.status = 429;
      // Groq fails with quota error -> falls back to Gemini, which also
      // keeps hitting quota until all fallback attempts are exhausted.
      mockGroqCreate.mockRejectedValue(quotaErr);
      mockGenerateContent.mockRejectedValue(quotaErr);

      const res = makeRes();
      await askFairFareAI({ body: { userId: user._id.toString(), query: "Hello" } }, res);
      expect(res._status).toBe(429);
      expect(res._body.errorType).toBe("UNEXPECTED_ERROR");
    });

    test("returns 503 service error on server 503", async () => {
      const user = await User.create({
        username: "testuser",
        email: "test@example.com",
        password: "Password123!",
        aiChatUsage: { count: 0 },
      });
      const err503 = new Error("Service Unavailable");
      err503.status = 503;
      mockGroqCreate.mockRejectedValue(err503);
      mockGenerateContent.mockRejectedValue(err503);

      const res = makeRes();
      await askFairFareAI({ body: { userId: user._id.toString(), query: "Hello" } }, res);
      expect(res._status).toBe(503);
      expect(res._body.errorType).toBe("SERVICE_ERROR");
    });

    test("returns 500 on generic unexpected error", async () => {
      const user = await User.create({
        username: "testuser",
        email: "test@example.com",
        password: "Password123!",
        aiChatUsage: { count: 0 },
      });
      const genErr = new Error("Unexpected crash");
      mockGroqCreate.mockRejectedValue(genErr);
      mockGenerateContent.mockRejectedValue(genErr);

      const res = makeRes();
      await askFairFareAI({ body: { userId: user._id.toString(), query: "Hello" } }, res);
      expect(res._status).toBe(500);
      expect(res._body.errorType).toBe("UNKNOWN_ERROR");
    });

    test("builds full user context with snapshot, groups (mentioned and not), expenses, friends, and hits cache on repeat", async () => {
      const user = await User.create({
        username: "ctx_user",
        email: "ctx@example.com",
        password: "Password123!",
        aiChatUsage: { count: 1, lastUsed: new Date() },
      });
      const friend = await User.create({
        username: "rahul",
        email: "rahul@example.com",
        password: "Password123!",
      });
      const group1 = await Group.create({
        name: "Goa Trip",
        description: "Beach vacation",
        members: [user._id, friend._id],
        tripTotal: 5000,
        from: new Date("2026-01-01"),
        to: new Date("2026-01-05"),
      });
      const group2 = await Group.create({
        name: "Office Lunch",
        members: [user._id, friend._id],
        tripTotal: 800,
      });

      await Expense.create({
        title: "Hotel",
        amount: 3000,
        category: "Travel",
        paidBy: user._id,
        group: group1._id,
        owedBy: [
          { user: user._id, amount: 1500 },
          { user: friend._id, amount: 1500 },
        ],
      });
      await Expense.create({
        title: "Taxi",
        amount: 500,
        category: "Transport",
        paidBy: friend._id,
        group: group1._id,
        owedBy: [{ user: user._id, amount: 250 }],
      });

      await UserFinancialSnapshot.create({
        userId: user._id,
        profile: { username: "ctx_user", groupsCount: 2, upiLinked: true },
        friends: [{ friendId: friend._id, friendName: "rahul", netBalance: 1250 }],
        groups: [
          { groupId: group1._id, groupName: "Goa Trip", yourTotalSpend: 3000, topCategory: "Travel" },
          { groupId: group2._id, groupName: "Office Lunch", yourTotalSpend: 400, topCategory: "Food" },
        ],
        spending: { totalSpend: 3400, categoryTotals: new Map([["Travel", 3000], ["Food", 400]]) },
        trends: { monthlyTotal: 3400, lastMonthTotal: 2000 },
      });

      mockGroqCreate.mockResolvedValue({
        choices: [{ message: { content: "## Goa Trip Summary" } }],
      });

      const query = "Tell me about Goa Trip expenses";
      const res1 = makeRes();
      await askFairFareAI({ body: { userId: user._id.toString(), query } }, res1);
      expect(res1._status).toBe(200);
      expect(res1._body.answer).toBe("## Goa Trip Summary");

      // Second identical call should hit aiCache
      const res2 = makeRes();
      await askFairFareAI({ body: { userId: user._id.toString(), query } }, res2);
      expect(res2._status).toBe(200);
      expect(res2._body.usageCount).toBe(3);

      // Verify invalidateAICache doesn't throw
      expect(() => invalidateAICache(user._id.toString())).not.toThrow();
    });

    test("handles empty Groq response by falling back to Gemini", async () => {
      const user = await User.create({
        username: "empty_groq",
        email: "emptygroq@example.com",
        password: "Password123!",
        aiChatUsage: { count: 0 },
      });
      await UserFinancialSnapshot.create({
        userId: user._id,
        profile: { username: "empty_groq" },
        friends: [],
        groups: [],
        spending: { totalSpend: 0 },
        trends: { monthlyTotal: 0, lastMonthTotal: 0 },
      });

      mockGroqCreate.mockResolvedValueOnce({ choices: [{ message: { content: "" } }] });
      mockGenerateContent.mockResolvedValueOnce({
        response: { text: () => "## Fallback OK" },
      });

      const res = makeRes();
      await askFairFareAI({ body: { userId: user._id.toString(), query: "Summary?" } }, res);
      expect(res._status).toBe(200);
      expect(res._body.answer).toBe("## Fallback OK");
    });

    test("handles query with no snapshot and no groups", async () => {
      const user = await User.create({
        username: "nosnap",
        email: "nosnap@example.com",
        password: "Password123!",
        aiChatUsage: { count: 0, lastUsed: new Date("2020-01-01") },
      });
      mockGroqCreate.mockResolvedValueOnce({
        choices: [{ message: { content: "## Fresh Day" } }],
      });

      const res = makeRes();
      await askFairFareAI({ body: { userId: user._id.toString(), query: "Hello" } }, res);
      expect(res._status).toBe(200);
      expect(res._body.usageCount).toBe(1);
    });
  });

  describe("parseExpensePrompt", () => {
    test("returns 400 if prompt/text is missing", async () => {
      const res = makeRes();
      await parseExpensePrompt({ body: {} }, res);
      expect(res._status).toBe(400);
      expect(res._body.message).toMatch(/Prompt\/text is required/i);
    });

    test("successfully parses expense using AI model", async () => {
      const user = await User.create({
        username: "testuser",
        email: "test@example.com",
        password: "Password123!",
      });

      mockGenerateContent.mockResolvedValueOnce({
        response: { text: () => '{"amount": 500, "title": "Lunch"}' },
      });

      const res = makeRes();
      await parseExpensePrompt({
        body: { prompt: "Spent 500 on lunch", userId: user._id.toString(), context: "group_quick" },
      }, res);

      expect(res._status).toBe(200);
      expect(res._body.amount).toBe(500);
      expect(res._body.title).toBe("Lunch");
    });

    test("falls back to regex extraction if AI returns malformed JSON", async () => {
      // Malformed JSON (trailing garbage) but with quoted keys the
      // regex-based fallback can still recover amount and title.
      mockGenerateContent.mockResolvedValueOnce({
        response: { text: () => '{"amount": 300, "title": "Coffee" extra-garbage' },
      });

      const res = makeRes();
      await parseExpensePrompt({ body: { prompt: "Coffee 300" } }, res);

      expect(res._status).toBe(200);
      expect(res._body.amount).toBe(300);
      expect(res._body.title).toBe("Coffee");
    });

    test("handles group_detailed context correctly with regex fallback", async () => {
      mockGenerateContent.mockResolvedValueOnce({
        response: {
          text: () =>
            '{"amount": 1200, "title": "Dinner", "paidBy": "current_user", "splitMode": "equally" extra',
        },
      });

      const res = makeRes();
      await parseExpensePrompt({ body: { prompt: "Dinner 1200", context: "group_detailed" } }, res);

      expect(res._status).toBe(200);
      expect(res._body.amount).toBe(1200);
      expect(res._body.paidBy).toBe("current_user");
      expect(res._body.splitMode).toBe("equally");
    });

    test("returns 503 if all AI models fail", async () => {
      mockGenerateContent.mockRejectedValue(new Error("API rate limit exceeded"));

      const res = makeRes();
      await parseExpensePrompt({ body: { prompt: "Test prompt" } }, res);

      expect(res._status).toBe(503);
      expect(res._body.message).toMatch(/AI service is temporarily unavailable/i);
    });

    test("returns 500 on unexpected exception (missing request body)", async () => {
      const res = makeRes();
      // No `body` on req -> TypeError inside outer try -> 500 handler
      await parseExpensePrompt({}, res);

      expect(res._status).toBe(500);
      expect(res._body.message).toBe("Failed to parse expense with AI");
    });

    test("handles personal context, group_detailed with memberNames, Group.find error, and retryable/non-retryable model errors", async () => {
      const user = await User.create({
        username: "parse_u",
        email: "parse_u@example.com",
        password: "Password123!",
      });
      await Group.create({ name: "Roadtrip", members: [user._id] });

      // personal context
      mockGenerateContent.mockResolvedValueOnce({
        response: { text: () => '```json\n{"amount": 150, "title": "Bus"}\n```' },
      });
      const resPersonal = makeRes();
      await parseExpensePrompt({ body: { text: "Bus 150", context: "personal" } }, resPersonal);
      expect(resPersonal._status).toBe(200);
      expect(resPersonal._body).toEqual({ amount: 150, title: "Bus" });

      // group_detailed with memberNames + groupList
      mockGenerateContent.mockResolvedValueOnce({
        response: { text: () => '{"amount": 800, "title": "Fuel", "groupId": null, "paidBy": "current_user", "splitMode": "equally", "splitWith": ["ALL"], "splitDetails": null}' },
      });
      const resDetailed = makeRes();
      await parseExpensePrompt({
        body: { prompt: "Fuel 800", userId: user._id.toString(), context: "group_detailed", memberNames: ["Alice", "Bob"] },
      }, resDetailed);
      expect(resDetailed._status).toBe(200);
      expect(resDetailed._body.title).toBe("Fuel");

      // Group.find error is non-fatal
      const groupSpy = jest.spyOn(Group, "find").mockImplementationOnce(() => ({
        select: () => Promise.reject(new Error("DB error")),
      }));
      mockGenerateContent.mockResolvedValueOnce({
        response: { text: () => '{"amount": 50, "title": "Snack", "groupId": null}' },
      });
      const resGrpErr = makeRes();
      await parseExpensePrompt({ body: { prompt: "Snack 50", userId: user._id.toString() } }, resGrpErr);
      expect(resGrpErr._status).toBe(200);
      groupSpy.mockRestore();

      // Retryable error types (503, 404, 429, generic retryable) then success
      const err503 = Object.assign(new Error("Service unavailable"), { status: 503 });
      const err404 = Object.assign(new Error("Model not found"), { status: 404 });
      const err429 = Object.assign(new Error("429 quota exceeded"), { status: 429 });
      mockGenerateContent
        .mockRejectedValueOnce(err503)
        .mockRejectedValueOnce(err404)
        .mockRejectedValueOnce(err429)
        .mockResolvedValueOnce({ response: { text: () => '{"amount": 90, "title": "Tea"}' } });
      const resRetry = makeRes();
      await parseExpensePrompt({ body: { prompt: "Tea 90" } }, resRetry);
      expect(resRetry._status).toBe(200);
      expect(resRetry._body.title).toBe("Tea");

      // Non-retryable error breaks immediately and returns 503
      mockGenerateContent.mockRejectedValueOnce(new Error("Invalid API key"));
      const resNonRetry = makeRes();
      await parseExpensePrompt({ body: { prompt: "Fail" } }, resNonRetry);
      expect(resNonRetry._status).toBe(503);
      expect(resNonRetry._body.error).toBe("Invalid API key");
      expect(MODELS.length).toBeGreaterThan(0);
    });
  });
});
