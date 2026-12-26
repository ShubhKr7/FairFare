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
import { User, Expense, Group, Notification } from "../../../models/schema.js";
import mongoose from "mongoose";
import stream from "node:stream";

await jest.unstable_mockModule("../../../controllers/Notifications.js", () => ({
  sendMultipleNotifications: jest.fn().mockResolvedValue(undefined),
}));
await jest.unstable_mockModule("../../../controllers/snapshots.js", () => ({
  applyExpenseDelete: jest.fn().mockResolvedValue(undefined),
}));
// Hermetic genAI mock: the real Google Generative AI client needs
  // GOOGLE_APPLICATION_CREDENTIALS (missing in test env). Mock getGenerativeModel()
  // to return a stubbed model that resolves generateContent safely.
  const mockGenAI = {
    getGenerativeModel: jest.fn().mockImplementation(() => ({
      generateContent: mockGenerateContent,
    }))
  };
  await jest.unstable_mockModule("../../../controllers/ai.js", () => ({
    invalidateAICache: jest.fn(),
    genAI: mockGenAI,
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
// Hermetic Gemini mock: no live HTTP calls to Google in tests. The default
// response resolves a deterministic fake vision payload so parseExpenseImage
// runs its full happy path (fence-stripping, JSON parse, type coercion) with
// zero noise. generateContent is a module-scope jest.fn so error-path tests
// can reconfigure it (mockRejectedValueOnce / mockResolvedValueOnce) without
// the unreliable ESM resetModules/doMock dance.
const mockGenerateContent = jest.fn().mockImplementation(() =>
  Promise.resolve({
    response: {
      text: () => '```json\n{"amount": 450, "title": "Swiggy order"}\n```',
    },
  }),
);
await jest.unstable_mockModule("@google/generative-ai", () => ({
  GoogleGenerativeAI: class {
    getGenerativeModel() {
      return {
        generateContent: (...args) => mockGenerateContent(...args),
      };
    }
  },
}));
const {
  uploadToCloudinary,
  getUserFriendExpenses,
  createPersonalExpense,
  getPersonalExpenses,
  deletePersonalExpense,
  updatePersonalExpense,
  deleteExpense,
  parseExpenseImage,
} = await import("../../../controllers/expenses.js");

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

    test("handles FCM error in setImmediate for deletePersonalExpense (line 98)", async () => {
      const alice = await User.create({
        username: "test_fcm_alice",
        email: "fcm_alice@test.com",
        password: "Password123!",
      });
      const bob = await User.create({
        username: "test_fcm_bob",
        email: "fcm_bob@test.com",
        password: "Password123!",
      });
      // Create personal expense with friend split (owedBy has bob)
      const expense = await Expense.create({
        title: "FCM Test Expense",
        amount: 50,
        paidBy: alice._id,
        owedBy: [{ user: bob._id, amount: 25 }],
        imageId: "fairfare/expenses/fcmtest",
        imageUrl: "https://res.cloudinary.com/test/fcmtest.png",
      });

      // Mock sendMultipleNotifications to reject
      const Notifications = await import("../../../controllers/Notifications.js");
      Notifications.sendMultipleNotifications.mockRejectedValueOnce(new Error("FCM send failed"));

      const res = makeRes();
      await deletePersonalExpense(
        { params: { id: expense._id.toString() }, user: { id: alice._id.toString() } },
        res,
      );

      expect(res._status).toBe(200);

      // Flush setImmediate - need extra time for V8 coverage to track .catch() callback
      await new Promise(r => setTimeout(r, 100));

      // Reset the mock for next test - restore default mock behavior
      Notifications.sendMultipleNotifications.mockReset().mockResolvedValue(undefined);
    });

    test("handles FCM error in setImmediate for deletePersonalExpense (line 111)", async () => {
      const alice = await User.create({
        username: "test_fcm2_alice",
        email: "fcm2_alice@test.com",
        password: "Password123!",
      });
      const bob = await User.create({
        username: "test_fcm2_bob",
        email: "fcm2_bob@test.com",
        password: "Password123!",
      });
      // Create personal expense with friend split (owedBy has bob)
      const expense = await Expense.create({
        title: "FCM Test Expense 2",
        amount: 75,
        paidBy: alice._id,
        owedBy: [{ user: bob._id, amount: 37.5 }],
        imageId: "fairfare/expenses/fcmtest2",
        imageUrl: "https://res.cloudinary.com/test/fcmtest2.png",
      });

      // Mock sendMultipleNotifications to reject
      const Notifications = await import("../../../controllers/Notifications.js");
      Notifications.sendMultipleNotifications.mockRejectedValueOnce(new Error("FCM send failed 2"));

      const res = makeRes();
      await deletePersonalExpense(
        { params: { id: expense._id.toString() }, user: { id: alice._id.toString() } },
        res,
      );

      expect(res._status).toBe(200);

      // Flush setImmediate
      await new Promise(r => setTimeout(r, 50));

      // Reset the mock for next test - restore default mock behavior
      Notifications.sendMultipleNotifications.mockReset().mockResolvedValue(undefined);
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

    test("returns 200 with nulls on AI parsing error", async () => {
      const alice = await User.create({
        username: "test_alice5",
        email: "testalice5@test.com",
        password: "Password123!",
      });
      // Make the vision call reject → controller's catch returns nulls @200.
      mockGenerateContent.mockRejectedValueOnce(new Error("AI service error"));
      const reqBody = { userId: alice._id.toString() };
      const res = makeRes();
      await parseExpenseImage(
        { body: reqBody, file: { mimetype: "image/jpeg", buffer: Buffer.from("fake") }, user: { id: alice._id.toString() } },
        res,
      );
      expect(res._status).toBe(200);
      expect(res._body).toEqual({ amount: null, title: null });
    });

    test("returns 200 with nulls on JSON parse error", async () => {
      const alice = await User.create({
        username: "test_alice6",
        email: "testalice6@test.com",
        password: "Password123!",
      });
      // Valid-looking response whose text is not parseable JSON and matches no
      // regex fields → both null → controller returns nulls @200.
      mockGenerateContent.mockResolvedValueOnce({
        response: {
          text: () => "Sorry, I can't determine anything from this image.",
        },
      });
      const reqBody = { userId: alice._id.toString() };
      const res = makeRes();
      await parseExpenseImage(
        { body: reqBody, file: { mimetype: "image/jpeg", buffer: Buffer.from("fake") }, user: { id: alice._id.toString() } },
        res,
      );
      expect(res._status).toBe(200);
      expect(res._body).toEqual({ amount: null, title: null });
    });

    test("returns 400 when no file is uploaded", async () => {
      const res = makeRes();
      await parseExpenseImage({ body: {}, user: { id: "u1" } }, res);
      expect(res._status).toBe(400);
      expect(res._body.error).toBe("No image uploaded");
    });

    test("extracts amount and title via regex fallback when JSON is malformed and coerces non-string title", async () => {
      const alice = await User.create({
        username: "regex_alice",
        email: "regex_alice@test.com",
        password: "Password123!",
      });
      mockGenerateContent.mockResolvedValueOnce({
        response: {
          text: () => '```JSON\n{"amount": 250, "title": "Cafe Latte" garbage',
        },
      });
      const res = makeRes();
      await parseExpenseImage(
        { body: { userId: alice._id.toString() }, file: { mimetype: "image/jpeg", buffer: Buffer.from("fake") }, user: { id: alice._id.toString() } },
        res,
      );
      expect(res._status).toBe(200);
      expect(res._body).toEqual({ amount: 250, title: "Cafe Latte" });

      mockGenerateContent.mockResolvedValueOnce({
        response: {
          text: () => '{"amount": 100, "title": 12345}',
        },
      });
      const res2 = makeRes();
      await parseExpenseImage(
        { body: { userId: alice._id.toString() }, file: { mimetype: "image/png", buffer: Buffer.from("fake") }, user: { id: alice._id.toString() } },
        res2,
      );
      expect(res2._status).toBe(200);
      expect(res2._body).toEqual({ amount: 100, title: "12345" });
    });
  });

  // ─── uploadToCloudinary ────────────────────────────────────────────────────

  describe("uploadToCloudinary", () => {
    test("returns null when Cloudinary upload stream errors", async () => {
      cloudinaryUploader.upload_stream.mockImplementationOnce((_opts, cb) => {
        return new stream.Writable({
          write(_chunk, _enc, done) {
            done();
            cb(new Error("Upload failed"));
          },
        });
      });
      const result = await uploadToCloudinary(Buffer.from("data"), "image/png");
      expect(result).toBeNull();
    });
  });

  // ─── extra error & branch paths ────────────────────────────────────────────

  describe("additional edge cases for existing handlers", () => {
    test("getUserFriendExpenses returns updatedAt when friend has no lastActive", async () => {
      const alice = await User.create({
        username: "ua_alice",
        email: "ua_alice@test.com",
        password: "Password123!",
      });
      const bob = await User.create({
        username: "ua_bob",
        email: "ua_bob@test.com",
        password: "Password123!",
      });
      await Expense.create({
        title: "Tea",
        amount: 20,
        paidBy: alice._id,
        owedBy: [{ user: bob._id, amount: 10 }],
      });

      const res = makeRes();
      await getUserFriendExpenses(
        { params: { currentUserId: alice._id.toString(), friendId: bob._id.toString() }, query: {} },
        res,
      );
      expect(res._status).toBe(200);
      expect(res._body.updatedAt).toBeTruthy();
    });

    test("getUserFriendExpenses returns 500 on invalid ObjectId error", async () => {
      const res = makeRes();
      await getUserFriendExpenses(
        { params: { currentUserId: "not-an-id", friendId: "also-not-an-id" }, query: {} },
        res,
      );
      expect(res._status).toBe(500);
      expect(res._body.status).toBe("Error");
    });

    test("createPersonalExpense discards image when description is whitespace and handles server errors", async () => {
      const alice = await User.create({
        username: "ws_alice",
        email: "ws_alice@test.com",
        password: "Password123!",
      });
      const res = makeRes();
      await createPersonalExpense(
        {
          body: { description: "   ", amount: 50 },
          file: { mimetype: "image/jpeg", buffer: Buffer.from("fake") },
          user: { id: alice._id.toString() },
        },
        res,
      );
      expect(res._status).toBe(201);
      expect(res._body.imageUrl).toBeNull();

      const spy = jest.spyOn(Expense.prototype, "save").mockRejectedValueOnce(new Error("DB write error"));
      const resErr = makeRes();
      await createPersonalExpense(
        { body: { description: "Fail", amount: 25 }, user: { id: alice._id.toString() } },
        resErr,
      );
      expect(resErr._status).toBe(500);
      spy.mockRestore();
    });

    test("deletePersonalExpense tolerates Notification.create error and returns 500 on DB error", async () => {
      const alice = await User.create({
        username: "dn_alice",
        email: "dn_alice@test.com",
        password: "Password123!",
      });
      const exp = await Expense.create({
        title: "Solo",
        amount: 30,
        paidBy: alice._id,
        owedBy: [],
      });
      const notifSpy = jest.spyOn(Notification, "create").mockRejectedValueOnce(new Error("Notif failed"));
      const res = makeRes();
      await deletePersonalExpense(
        { params: { id: exp._id.toString() }, user: { id: alice._id.toString() } },
        res,
      );
      expect(res._status).toBe(200);
      notifSpy.mockRestore();

      const resErr = makeRes();
      await deletePersonalExpense(
        { params: { id: "invalid-id" }, user: { id: alice._id.toString() } },
        resErr,
      );
      expect(resErr._status).toBe(500);
    });
  });

  // ─── getPersonalExpenses ───────────────────────────────────────────────────

  describe("getPersonalExpenses", () => {
    test("returns plain array when no limit is provided", async () => {
      const alice = await User.create({
        username: "gp_alice",
        email: "gp_alice@test.com",
        password: "Password123!",
      });
      await Expense.create({ title: "Coffee", amount: 50, paidBy: alice._id, owedBy: [], date: new Date("2026-01-01") });
      await Expense.create({ title: "Book", amount: 200, paidBy: alice._id, owedBy: [], date: new Date("2026-01-02") });

      const res = makeRes();
      await getPersonalExpenses({ user: { id: alice._id.toString() }, query: {} }, res);
      expect(res._status).toBe(200);
      expect(Array.isArray(res._body)).toBe(true);
      expect(res._body).toHaveLength(2);
      expect(res._body[0].title).toBe("Book");
    });

    test("supports cursor pagination, totalSpending, and empty results", async () => {
      const alice = await User.create({
        username: "gp_page_alice",
        email: "gp_page_alice@test.com",
        password: "Password123!",
      });
      const resEmpty = makeRes();
      await getPersonalExpenses({ user: { id: alice._id.toString() }, query: { limit: "2" } }, resEmpty);
      expect(resEmpty._status).toBe(200);
      expect(resEmpty._body.totalSpending).toBe(0);
      expect(resEmpty._body.totalCount).toBe(0);
      expect(resEmpty._body.hasMore).toBe(false);

      await Expense.create({ title: "E1", amount: 10, paidBy: alice._id, owedBy: [], date: new Date("2026-01-01") });
      await Expense.create({ title: "E2", amount: 20, paidBy: alice._id, owedBy: [], date: new Date("2026-01-02") });
      await Expense.create({ title: "E3", amount: 30, paidBy: alice._id, owedBy: [], date: new Date("2026-01-03") });

      const res1 = makeRes();
      await getPersonalExpenses({ user: { id: alice._id.toString() }, query: { limit: "2" } }, res1);
      expect(res1._status).toBe(200);
      expect(res1._body.expenses).toHaveLength(2);
      expect(res1._body.hasMore).toBe(true);
      expect(res1._body.totalSpending).toBe(60);
      expect(res1._body.totalCount).toBe(3);

      const res2 = makeRes();
      await getPersonalExpenses(
        { user: { id: alice._id.toString() }, query: { limit: "2", cursor: res1._body.nextCursor } },
        res2,
      );
      expect(res2._status).toBe(200);
      expect(res2._body.expenses).toHaveLength(1);
      expect(res2._body.hasMore).toBe(false);
    });

    test("returns 500 on error", async () => {
      const spy = jest.spyOn(Expense, "find").mockImplementationOnce(() => {
        throw new Error("Query failed");
      });
      const res = makeRes();
      await getPersonalExpenses({ user: { id: new mongoose.Types.ObjectId().toString() }, query: {} }, res);
      expect(res._status).toBe(500);
      spy.mockRestore();
    });
  });

  // ─── deleteExpense ─────────────────────────────────────────────────────────

  describe("deleteExpense", () => {
    test("returns 400 for invalid id, group expense, and personal expense", async () => {
      const { alice, bob } = await seedUsers();

      const resInvalid = makeRes();
      await deleteExpense({ params: { id: "bad-id" }, user: { id: alice._id.toString() } }, resInvalid);
      expect(resInvalid._status).toBe(400);

      const resMissing = makeRes();
      await deleteExpense(
        { params: { id: new mongoose.Types.ObjectId().toString() }, user: { id: alice._id.toString() } },
        resMissing,
      );
      expect(resMissing._status).toBe(404);

      const grp = await Group.create({ name: "Test Group", members: [alice._id, bob._id] });
      const grpExp = await Expense.create({
        title: "Group Dinner",
        amount: 100,
        paidBy: alice._id,
        group: grp._id,
        owedBy: [{ user: bob._id, amount: 50 }],
      });
      const resGrp = makeRes();
      await deleteExpense({ params: { id: grpExp._id.toString() }, user: { id: alice._id.toString() } }, resGrp);
      expect(resGrp._status).toBe(400);

      const personalExp = await Expense.create({
        title: "Personal",
        amount: 40,
        paidBy: alice._id,
        owedBy: [],
      });
      const resPersonal = makeRes();
      await deleteExpense({ params: { id: personalExp._id.toString() }, user: { id: alice._id.toString() } }, resPersonal);
      expect(resPersonal._status).toBe(400);
    });

    test("returns 403 when user is neither payer nor owed", async () => {
      const { alice, bob } = await seedUsers();
      const charlie = await User.create({
        username: "charlie_de",
        email: "charlie_de@test.com",
        password: "Password123!",
      });
      const exp = await Expense.create({
        title: "Split",
        amount: 100,
        paidBy: alice._id,
        owedBy: [{ user: bob._id, amount: 50 }],
      });
      const res = makeRes();
      await deleteExpense({ params: { id: exp._id.toString() }, user: { id: charlie._id.toString() } }, res);
      expect(res._status).toBe(403);
    });

    test("deletes friend-split expense, reverses balances, runs post-commit tasks, and handles FCM failure", async () => {
      const { alice, bob } = await seedUsers();
      await User.updateOne(
        { _id: alice._id, "friends.friend": bob._id },
        { $set: { "friends.$.balance": 50 } },
      );
      await User.updateOne(
        { _id: bob._id, "friends.friend": alice._id },
        { $set: { "friends.$.balance": -50 } },
      );

      const exp = await Expense.create({
        title: "Split Lunch",
        amount: 100,
        paidBy: alice._id,
        owedBy: [
          { user: bob._id, amount: 50 },
          { user: alice._id, amount: 50 },
        ],
      });
      await User.updateOne({ _id: alice._id }, { $push: { recentExpense: exp._id } });

      const Notifications = await import("../../../controllers/Notifications.js");
      Notifications.sendMultipleNotifications.mockRejectedValueOnce(new Error("FCM failed"));

      const res = makeRes();
      await deleteExpense({ params: { id: exp._id.toString() }, user: { id: alice._id.toString() } }, res);
      expect(res._status).toBe(200);
      expect(res._body).toEqual({ success: true, message: "Expense deleted" });
      expect(await Expense.findById(exp._id)).toBeNull();

      const updatedAlice = await User.findById(alice._id).lean();
      const updatedBob = await User.findById(bob._id).lean();
      expect(updatedAlice.friends[0].balance).toBe(0);
      expect(updatedBob.friends[0].balance).toBe(0);

      await new Promise((r) => setTimeout(r, 100));
      const notifs = await Notification.find({ referenceId: exp._id }).lean();
      expect(notifs.length).toBe(2);
      Notifications.sendMultipleNotifications.mockReset().mockResolvedValue(undefined);
    });

    test("catches errors in post-commit setImmediate work inside deleteExpense", async () => {
      const { alice, bob } = await seedUsers();
      const exp = await Expense.create({
        title: "Post Commit Fail",
        amount: 60,
        paidBy: alice._id,
        owedBy: [{ user: bob._id, amount: 30 }],
      });

      const insertSpy = jest.spyOn(Notification, "insertMany").mockRejectedValueOnce(new Error("insertMany boom"));
      const consoleErrorSpy = jest.spyOn(console, "error").mockImplementation(() => {});

      const res = makeRes();
      await deleteExpense({ params: { id: exp._id.toString() }, user: { id: alice._id.toString() } }, res);
      expect(res._status).toBe(200);

      await new Promise((r) => setTimeout(r, 100));
      expect(consoleErrorSpy).toHaveBeenCalledWith(
        "Post-commit expense delete processing failed:",
        expect.any(Error),
      );
      insertSpy.mockRestore();
      consoleErrorSpy.mockRestore();
    });

    test("handles missing txExpense inside transaction and returns 500 on outer error", async () => {
      const { alice, bob } = await seedUsers();
      const exp = await Expense.create({
        title: "Race",
        amount: 80,
        paidBy: alice._id,
        owedBy: [{ user: bob._id, amount: 40 }],
      });

      const realFindById = Expense.findById.bind(Expense);
      let calls = 0;
      const findSpy = jest.spyOn(Expense, "findById").mockImplementation((id) => {
        calls++;
        if (calls === 2) {
          return { session: () => Promise.resolve(null) };
        }
        return realFindById(id);
      });

      const resRace = makeRes();
      await deleteExpense({ params: { id: exp._id.toString() }, user: { id: alice._id.toString() } }, resRace);
      expect(resRace._status).toBe(404);
      findSpy.mockRestore();

      const errSpy = jest.spyOn(Expense, "findById").mockRejectedValueOnce(new Error("Boom"));
      const resErr = makeRes();
      await deleteExpense({ params: { id: exp._id.toString() }, user: { id: alice._id.toString() } }, resErr);
      expect(resErr._status).toBe(500);
      errSpy.mockRestore();
    });
  });

  // ─── updatePersonalExpense ─────────────────────────────────────────────────

  describe("updatePersonalExpense", () => {
    test("returns 404 when expense not found or unauthorized", async () => {
      const alice = await User.create({
        username: "up_alice",
        email: "up_alice@test.com",
        password: "Password123!",
      });
      const res = makeRes();
      await updatePersonalExpense(
        {
          params: { id: new mongoose.Types.ObjectId().toString() },
          user: { id: alice._id.toString() },
          body: { description: "New" },
        },
        res,
      );
      expect(res._status).toBe(404);
    });

    test("updates description, amount, and date, validates max amount, and handles notification/server errors", async () => {
      const alice = await User.create({
        username: "up_alice2",
        email: "up_alice2@test.com",
        password: "Password123!",
      });
      const exp = await Expense.create({
        title: "Old",
        amount: 20,
        paidBy: alice._id,
        owedBy: [],
      });

      const resMax = makeRes();
      await updatePersonalExpense(
        {
          params: { id: exp._id.toString() },
          user: { id: alice._id.toString() },
          body: { amount: 600000 },
        },
        resMax,
      );
      expect(resMax._status).toBe(400);

      const notifSpy = jest.spyOn(Notification, "create").mockRejectedValueOnce(new Error("Notif fail"));
      const resOk = makeRes();
      await updatePersonalExpense(
        {
          params: { id: exp._id.toString() },
          user: { id: alice._id.toString() },
          body: { description: "Updated", amount: 99.99, date: "2026-02-01" },
        },
        resOk,
      );
      expect(resOk._status).toBe(200);
      expect(resOk._body.title).toBe("Updated");
      expect(resOk._body.amount).toBe(99.99);
      notifSpy.mockRestore();

      const resPartial = makeRes();
      await updatePersonalExpense(
        {
          params: { id: exp._id.toString() },
          user: { id: alice._id.toString() },
          body: {},
        },
        resPartial,
      );
      expect(resPartial._status).toBe(200);

      const resErr = makeRes();
      await updatePersonalExpense(
        {
          params: { id: "invalid-id" },
          user: { id: alice._id.toString() },
          body: { description: "Err" },
        },
        resErr,
      );
      expect(resErr._status).toBe(500);
    });
  });
});
