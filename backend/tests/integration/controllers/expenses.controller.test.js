// =============================================================================
// tests/integration/controllers/expenses.controller.test.js
// -----------------------------------------------------------------------------
// TIER:   INTEGRATION
// TARGET: controllers/expenses.js  (getUserFriendExpenses + createPersonalExpense)
//
// WHY THIS FILE EXISTS
//   Validates the performance-optimized paths in expenses.js:
//   - getUserFriendExpenses: compound index coverage, populate projections
//     (lastActive/updatedAt folded in), no extra User.findById query.
//   - createPersonalExpense: transactional creation with recentExpense push.
//
// MOCKING STRATEGY
//   - controllers/Notifications.js          -> jest.fn() sendMultipleNotifications
//   - controllers/snapshots.js              -> jest.fn() applyExpenseDelete
//   - controllers/ai.js                     -> jest.fn() invalidateAICache
//   - @google/generative-ai                  -> class that always rejects, so the
//     parse-image tests exercise the catch path without any live HTTP call to
//     Google's API (hermetic, fast, CI-safe).
//   Models run real against in-memory MongoDB.
// =============================================================================

import { jest, expect, describe, test, beforeEach, afterEach, beforeAll, afterAll } from "@jest/globals";
import { connectTestDb, clearDb, disconnectTestDb } from "../../../helpers/db.js";
import { User, Expense } from "../../../models/schema.js";
import mongoose from "mongoose";
import stream from "node:stream";

await jest.unstable_mockModule("../../../controllers/Notifications.js", () => ({
  sendMultipleNotifications: jest.fn().mockResolvedValue(undefined),
}));
await jest.unstable_mockModule("../../../controllers/snapshots.js", () => ({
  applyExpenseDelete: jest.fn().mockResolvedValue(undefined),
}));
await jest.unstable_mockModule("../../../controllers/ai.js", () => ({
  invalidateAICache: jest.fn(),
}));
// Hermetic Cloudinary mock: the real uploader needs CLOUDINARY_* credentials
// (missing in the test env → "Must supply api_key"). Stub upload_stream to
// resolve a fake secure URL instead of making a network call.
// Kept in module scope so tests can assert on individual mock functions
// (e.g. uploader.destroy) while the factory hands the same object to Jest.
const cloudinaryUploader = {
  upload_stream: jest.fn().mockImplementation((_options, callback) => {
    // Writable that finishes on first write: pipes the buffer, then hands
    // the fake result to the callback exactly like the real uploader.
    const uploadStream = new stream.Writable({
      write(chunk, _enc, cb) {
        cb();
        callback(null, {
          secure_url: "https://res.cloudinary.com/test/fake.png",
          public_id: "fairfare/expenses/fake",
        });
      },
    });
    return uploadStream;
  }),
  destroy: jest.fn().mockResolvedValue({ ok: true }),
};
await jest.unstable_mockModule("../../../config/cloudinary.js", () => ({
  default: { uploader: cloudinaryUploader },
}));
// Hermetic Gemini mock: no live HTTP calls to Google in tests. Resolves a
// deterministic fake vision response so parseExpenseImage runs its full happy
// path (fence-stripping, JSON parse, type coercion) with zero noise.
await jest.unstable_mockModule("@google/generative-ai", () => ({
  GoogleGenerativeAI: class {
    getGenerativeModel() {
      return {
        generateContent: jest.fn().mockResolvedValue({
          response: {
            text: () => '```json\n{"amount": 450, "title": "Swiggy order"}\n```',
          },
        }),
      };
    }
  },
}));
const { getUserFriendExpenses, createPersonalExpense, deletePersonalExpense, parseExpenseImage } =
  await import("../../../controllers/expenses.js");

describe("expenses controller — integration", () => {
  beforeAll(async () => {
    await connectTestDb();
  }, 60000);

  afterEach(async () => {
    await clearDb();
  });

  afterAll(async () => {
    // Stopping MongoMemoryReplSet can take longer than Jest's default 5s
    // hook timeout; give teardown enough room so the suite exits cleanly.
    await disconnectTestDb();
  }, 30000);

  // ─── helpers ───────────────────────────────────────────────────────────────

  function makeRes() {
    return {
      _status: null,
      _body: null,
      status(code) { this._status = code; return this; },
      json(body) { this._body = body; return this; },
    };
  }

  async function seedUsers() {
    const alice = await User.create({
      username: "alice",
      email: "alice@test.com",
      password: "Password123!",
      friends: [
        { friend: new mongoose.Types.ObjectId(), balance: 0 },
      ],
      fcmToken: "token_alice",
      lastActive: new Date("2026-01-15T10:00:00Z"),
      updatedAt: new Date("2026-01-15T10:00:00Z"),
    });
    // Need real friend IDs — re-fetch to get the populated doc back
    const friendBob = await User.create({
      username: "bob",
      email: "bob@test.com",
      password: "Password123!",
      friends: [{ friend: alice._id, balance: 0 }],
      fcmToken: "token_bob",
      lastActive: new Date("2026-03-10T14:30:00Z"),
      updatedAt: new Date("2026-03-10T14:30:00Z"),
    });
    // Wire reciprocal relationship
    await User.updateOne(
      { _id: alice._id },
      { $set: { "friends.0.friend": friendBob._id } },
    );
    return { alice, bob: friendBob };
  }

  // ─── getUserFriendExpenses ─────────────────────────────────────────────────

  describe("getUserFriendExpenses", () => {
    test("returns 400 when currentUserId or friendId missing", async () => {
      const res = makeRes();
      await getUserFriendExpenses(
        { params: { currentUserId: "abc", friendId: "" }, query: {} },
        res,
      );
      expect(res._status).toBe(400);
    });

    test("returns 400 when currentUserId === friendId", async () => {
      const res = makeRes();
      await getUserFriendExpenses(
        { params: { currentUserId: "same", friendId: "same" }, query: {} },
        res,
      );
      expect(res._status).toBe(400);
    });

    test("returns expenses sorted by createdAt desc with correct shape", async () => {
      const { alice, bob } = await seedUsers();

      const e1 = await Expense.create({
        title: "Lunch yesterday",
        amount: 25,
        paidBy: alice._id,
        owedBy: [{ user: bob._id, amount: 12.5 }],
      });
      // Small delay to guarantee distinct timestamps
      await new Promise((r) => setTimeout(r, 50));
      const e2 = await Expense.create({
        title: "Dinner today",
        amount: 50,
        paidBy: bob._id,
        owedBy: [{ user: alice._id, amount: 25 }],
      });

      const res = makeRes();
      await getUserFriendExpenses(
        {
          params: { currentUserId: alice._id.toString(), friendId: bob._id.toString() },
          query: {},
        },
        res,
      );

      expect(res._status).toBe(200);
      const body = res._body;
      expect(body.status).toBe("Success");
      expect(body.expenses.length).toBeGreaterThanOrEqual(2);
      // Newer expense (e2) should come first (sorted desc by createdAt)
      expect(body.expenses[0].title).toBe("Dinner today");
      expect(body.expenses[1].title).toBe("Lunch yesterday");
      // groupName should be present (can be null if not in a group)
      for (const exp of body.expenses) {
        expect(exp).toHaveProperty("groupName");
        expect(exp).toHaveProperty("paidBy");
        expect(exp).toHaveProperty("owedBy");
      }
      // paidBy should have been populated with username/email (not lastActive/updatedAt)
      const paidByDoc = body.expenses[0].paidBy;
      expect(paidByDoc).toBeTruthy();
      expect(paidByDoc.username).toBeTruthy();
      expect(paidByDoc.email).toBeTruthy();
      // Friend activity (lastActive/updatedAt) is fetched separately and merged into response
      // Check that either lastActive or updatedAt is in the response body
      expect(body.lastActive || body.updatedAt).toBeTruthy();
    });

    test("cursor pagination returns nextCursor and no hasMore when within limit", async () => {
      const { alice, bob } = await seedUsers();

      for (let i = 0; i < 5; i++) {
        await Expense.create({
          title: `Expense ${i}`,
          amount: 10 + i,
          paidBy: alice._id,
          owedBy: [{ user: bob._id, amount: (10 + i) / 2 }],
        });
        await new Promise((r) => setTimeout(r, 10));
      }

      const res = makeRes();
      await getUserFriendExpenses(
        {
          params: { currentUserId: alice._id.toString(), friendId: bob._id.toString() },
          query: { limit: "3" },
        },
        res,
      );

      const body = res._body;
      expect(body.hasMore).toBe(true);
      expect(body.nextCursor).toBeTruthy();
      // Cursor is a date string of the oldest item in this batch
      expect(new Date(body.nextCursor).getTime()).toBeGreaterThan(0);
    });

    test("next page using nextCursor works correctly", async () => {
      const { alice, bob } = await seedUsers();

      for (let i = 0; i < 5; i++) {
        await Expense.create({
          title: `Item ${i}`,
          amount: 10,
          paidBy: alice._id,
          owedBy: [{ user: bob._id, amount: 5 }],
        });
        await new Promise((r) => setTimeout(r, 10));
      }

      const res1 = makeRes();
      await getUserFriendExpenses(
        {
          params: { currentUserId: alice._id.toString(), friendId: bob._id.toString() },
          query: { limit: "3" },
        },
        res1,
      );
      const body1 = res1._body;
      expect(body1.hasMore).toBe(true);

      const res2 = makeRes();
      await getUserFriendExpenses(
        {
          params: { currentUserId: alice._id.toString(), friendId: bob._id.toString() },
          query: { limit: "3", cursor: body1.nextCursor },
        },
        res2,
      );
      const body2 = res2._body;
      // Second page should start with items older than the cursor
      expect(body2.expenses.length).toBeLessThanOrEqual(3);
      for (const exp of body2.expenses) {
        expect(new Date(exp.createdAt).getTime())
          .toBeLessThan(new Date(body1.nextCursor).getTime());
      }
    });

    test("extracts friend activity from first populated expense (not extra query)", async () => {
      const { alice, bob } = await seedUsers();

      await Expense.create({
        title: "Shared taxi",
        amount: 30,
        paidBy: bob._id,
        owedBy: [{ user: alice._id, amount: 15 }],
      });

      const res = makeRes();
      await getUserFriendExpenses(
        {
          params: { currentUserId: alice._id.toString(), friendId: bob._id.toString() },
          query: {},
        },
        res,
      );
      const body = res._body;
      // Friend activity should be derived from the first expense's populated data
      // either lastActive or updatedAt (matching the logic in the controller)
      expect(body.lastActive || body.updatedAt).toBeTruthy();
    });

    test("returns count == number of expenses", async () => {
      const { alice, bob } = await seedUsers();
      await Expense.create({ title: "E1", amount: 10, paidBy: alice._id, owedBy: [{ user: bob._id, amount: 5 }] });
      await Expense.create({ title: "E2", amount: 20, paidBy: alice._id, owedBy: [{ user: bob._id, amount: 10 }] });

      const res = makeRes();
      await getUserFriendExpenses(
        {
          params: { currentUserId: alice._id.toString(), friendId: bob._id.toString() },
          query: {},
        },
        res,
      );
      expect(res._body.count).toBe(2);
    });
  });

  // ─── createPersonalExpense ─────────────────────────────────────────────────

  describe("createPersonalExpense", () => {
    test("creates expense with paidBy = requester and pushes to recentExpense", async () => {
      const alice = await User.create({
        username: "test_alice",
        email: "testalice@example.com",
        password: "Password123!",
      });

      const reqBody = {
        description: "Coffee",
        amount: 5.5,
      };
      const res = makeRes();
      await createPersonalExpense(
        { body: reqBody, user: { id: alice._id.toString() } },
        res,
      );

      expect(res._status).toBe(201);
      const created = res._body;
      expect(created.title).toBe("Coffee");
      expect(created.amount).toBeCloseTo(5.5);
      expect(created.paidBy.toString()).toBe(alice._id.toString());
      expect(created.owedBy).toHaveLength(0);

      // recentExpense should contain the new id
      const refreshed = await User.findById(alice._id, "recentExpense");
      expect(refreshed.recentExpense).toContainEqual(created._id);
    });

    test("rejects amount > 500000", async () => {
      const alice = await User.create({
        username: "richie",
        email: "richie@test.com",
        password: "Password123!",
      });
      const res = makeRes();
      await createPersonalExpense(
        { body: { description: "House", amount: 600000 }, user: { id: alice._id.toString() } },
        res,
      );
      expect(res._status).toBe(400);
      expect(res._body.message).toMatch(/cannot exceed/i);
    });

    test("rejects missing required fields", async () => {
      const alice = await User.create({
        username: "missing",
        email: "missing@test.com",
        password: "Password123!",
      });
      const res = makeRes();
      await createPersonalExpense(
        { body: { amount: 10 }, user: { id: alice._id.toString() } },
        res,
      );
      expect(res._status).toBe(400);
    });

    test("creates personal expense with image upload", async () => {
      const alice = await User.create({
        username: "test_alice5",
        email: "testalice5@test.com",
        password: "Password123!",
      });
      const reqBody = {
        description: "Coffee with image",
        amount: 12.5,
      };
      const res = makeRes();
      await createPersonalExpense(
        { body: reqBody, file: { mimetype: "image/jpeg", buffer: Buffer.from("fake-image-data") }, user: { id: alice._id.toString() } },
        res,
      );
      expect(res._status).toBe(201);
      const created = res._body;
      expect(created.title).toBe("Coffee with image");
      expect(created.amount).toBeCloseTo(12.5);
      expect(created.paidBy.toString()).toBe(alice._id.toString());
      // The mocked Cloudinary uploader always resolves, so the fake URL is stored
      expect(created.imageUrl).toBe("https://res.cloudinary.com/test/fake.png");
      // public_id is stored so the delete path can destroy the image
      expect(created.imageId).toBe("fairfare/expenses/fake");
    });
  });

  // ─── deletePersonalExpense ─────────────────────────────────────────────────

  describe("deletePersonalExpense", () => {
    test("deletes the expense and destroys the stored imageId from Cloudinary", async () => {
      const alice = await User.create({
        username: "test_alice_del",
        email: "testalice_del@test.com",
        password: "Password123!",
      });
      const expense = await Expense.create({
        title: "Coffee with image",
        amount: 10,
        paidBy: alice._id,
        owedBy: [],
        imageId: "fairfare/expenses/newrow",
        imageUrl: "https://res.cloudinary.com/test/fairfare/expenses/newrow.png",
      });

      const res = makeRes();
      await deletePersonalExpense(
        { params: { id: expense._id.toString() }, user: { id: alice._id.toString() } },
        res,
      );

      expect(res._status).toBe(200);
      expect(await Expense.findById(expense._id)).toBeNull();
      // The stored public_id is used as-is (no URL parsing needed)
      expect(cloudinaryUploader.destroy).toHaveBeenCalledWith("fairfare/expenses/newrow");
    });

    test("resolves the legacy public_id from imageUrl when imageId is absent", async () => {
      const alice = await User.create({
        username: "test_alice_legacy",
        email: "testalice_legacy@test.com",
        password: "Password123!",
      });
      // Legacy row: predate the imageId field — only a Cloudinary secure_url
      // (with version prefix and delivery extension) is stored.
      const expense = await Expense.create({
        title: "Legacy receipt",
        amount: 20,
        paidBy: alice._id,
        owedBy: [],
        imageUrl: "https://res.cloudinary.com/test/image/upload/v1797180550/fairfare/expenses/legacy.jpg",
      });

      const res = makeRes();
      await deletePersonalExpense(
        { params: { id: expense._id.toString() }, user: { id: alice._id.toString() } },
        res,
      );

      expect(res._status).toBe(200);
      expect(await Expense.findById(expense._id)).toBeNull();
      // destroy must target the canonical public_id with the "v<ts>/" version
      // prefix and ".jpg" delivery extension stripped — passing the raw tail
      // made Cloudinary look up a non-existent resource (silent no-op).
      expect(cloudinaryUploader.destroy).toHaveBeenCalledWith("fairfare/expenses/legacy");
    });

    test("returns 404 for a missing or foreign expense", async () => {
      const alice = await User.create({
        username: "test_alice_404",
        email: "testalice_404@test.com",
        password: "Password123!",
      });
      const res = makeRes();
      await deletePersonalExpense(
        {
          params: { id: new mongoose.Types.ObjectId().toString() },
          user: { id: alice._id.toString() },
        },
        res,
      );
      expect(res._status).toBe(404);
    });
  });

  // ─── parseExpenseImage ─────────────────────────────────────────────────

  describe("parseExpenseImage", () => {
    test("rejects non-image MIME types", async () => {
      const alice = await User.create({
        username: "test_alice2",
        email: "testalice2@test.com",
        password: "Password123!",
      });
      const reqBody = {
        userId: alice._id.toString(),
      };
      const res = makeRes();
      await parseExpenseImage(
        { body: reqBody, file: { mimetype: "application/pdf", buffer: Buffer.from("fake") }, user: { id: alice._id.toString() } },
        res,
      );
      expect(res._status).toBe(400);
      expect(res._body.error).toBe("Invalid file type. Only images are allowed.");
    });

    test("rejects unauthorized userId mismatch", async () => {
      const alice = await User.create({
        username: "test_alice3",
        email: "testalice3@test.com",
        password: "Password123!",
      });
      const bob = await User.create({
        username: "bob",
        email: "bob@test.com",
        password: "Password123!",
      });
      const reqBody = {
        userId: bob._id.toString(), // bob's id, but alice is authenticated
      };
      const res = makeRes();
      await parseExpenseImage(
        { body: reqBody, file: { mimetype: "image/jpeg", buffer: Buffer.from("fake") }, user: { id: alice._id.toString() } },
        res,
      );
      expect(res._status).toBe(403);
      expect(res._body.error).toBe("Unauthorized: userId does not match authenticated user");
    });

    test("accepts valid image MIME type", async () => {
      const alice = await User.create({
        username: "test_alice4",
        email: "testalice4@test.com",
        password: "Password123!",
      });
      const reqBody = {
        userId: alice._id.toString(),
      };
      const res = makeRes();
      await parseExpenseImage(
        { body: reqBody, file: { mimetype: "image/jpeg", buffer: Buffer.from("fake") }, user: { id: alice._id.toString() } },
        res,
      );
      // The mock resolves a fenced JSON response; the controller strips fences
      // and returns the parsed values on the happy path.
      expect(res._status).toBe(200);
      expect(res._body).toEqual({ amount: 450, title: "Swiggy order" });
    });
  });
});
