// =============================================================================
// tests/unit/controllers/expenses.controller.test.js
// -----------------------------------------------------------------------------
// TIER:   UNIT
// TARGET: controllers/expenses.js
// Pure unit tests with mocked Mongoose, Cloudinary, Gemini, and helpers.
// =============================================================================

import { jest, expect, describe, test, beforeEach } from "@jest/globals";
import stream from "node:stream";

const mockSession = {
  withTransaction: jest.fn(async (fn) => fn()),
  endSession: jest.fn(),
};

const mockStartSession = jest.fn(async () => mockSession);
const mockExpenseFind = jest.fn();
const mockExpenseFindOne = jest.fn();
const mockExpenseFindById = jest.fn();
const mockExpenseFindByIdAndDelete = jest.fn();
const mockExpenseDeleteOne = jest.fn();
const mockExpenseAggregate = jest.fn();
const mockExpenseSave = jest.fn();

const mockUserFindById = jest.fn();
const mockUserFindByIdAndUpdate = jest.fn();
const mockUserUpdateOne = jest.fn();
const mockNotificationCreate = jest.fn();
const mockNotificationInsertMany = jest.fn();
const mockDeleteCloudinaryImage = jest.fn();
const mockApplyExpenseDelete = jest.fn();
const mockInvalidateAICache = jest.fn();
const mockSendMultipleNotifications = jest.fn();
const mockGenerateContent = jest.fn();

const mockUploadStream = jest.fn();

function MockExpense(doc) {
  Object.assign(this, doc);
  this._id = doc._id || "exp-1";
  this.save = mockExpenseSave;
}
MockExpense.find = mockExpenseFind;
MockExpense.findOne = mockExpenseFindOne;
MockExpense.findById = mockExpenseFindById;
MockExpense.findByIdAndDelete = mockExpenseFindByIdAndDelete;
MockExpense.deleteOne = mockExpenseDeleteOne;
MockExpense.aggregate = mockExpenseAggregate;

await jest.unstable_mockModule("mongoose", () => ({
  default: {
    startSession: mockStartSession,
    Types: {
      ObjectId: Object.assign(
        function ObjectId(id) {
          this.id = id;
          this.toString = () => String(id);
        },
        {
          isValid: jest.fn((id) => typeof id === "string" && id.length === 24),
        }
      ),
    },
  },
}));

await jest.unstable_mockModule("../../../models/schema.js", () => ({
  Expense: MockExpense,
  User: {
    findById: mockUserFindById,
    findByIdAndUpdate: mockUserFindByIdAndUpdate,
    updateOne: mockUserUpdateOne,
  },
  Notification: {
    create: mockNotificationCreate,
    insertMany: mockNotificationInsertMany,
  },
}));

await jest.unstable_mockModule("../../../config/cloudinary.js", () => ({
  default: {
    uploader: { upload_stream: mockUploadStream },
  },
}));

await jest.unstable_mockModule("../../../utils/cloudinaryImage.js", () => ({
  deleteCloudinaryImage: mockDeleteCloudinaryImage,
}));

await jest.unstable_mockModule("../../../controllers/Notifications.js", () => ({
  sendMultipleNotifications: mockSendMultipleNotifications,
}));

await jest.unstable_mockModule("../../../controllers/snapshots.js", () => ({
  applyExpenseDelete: mockApplyExpenseDelete,
}));

// Hermetic genAI mock for unit tests
  // Module-scope mockGenerateContent above so per-test mockResolvedValueOnce configurations work
  const mockGenAI = {
    getGenerativeModel: jest.fn().mockReturnValue({
      generateContent: mockGenerateContent,
    })
  };
  await jest.unstable_mockModule("../../../controllers/ai.js", () => ({
    invalidateAICache: mockInvalidateAICache,
    genAI: mockGenAI,
  }));

await jest.unstable_mockModule("@google/generative-ai", () => ({
  GoogleGenerativeAI: class {
    getGenerativeModel() {
      return { generateContent: (...args) => mockGenerateContent(...args) };
    }
  },
}));

const {
  uploadToCloudinary,
  parseExpenseImage,
  getUserFriendExpenses,
  createPersonalExpense,
  getPersonalExpenses,
  deletePersonalExpense,
  deleteExpense,
  updatePersonalExpense,
} = await import("../../../controllers/expenses.js");

function makeRes() {
  return {
    _status: null,
    _body: null,
    headersSent: false,
    status(code) {
      this._status = code;
      return this;
    },
    json(body) {
      if (this._status === null) this._status = 200;
      this._body = body;
      this.headersSent = true;
      return this;
    },
  };
}

describe("Expenses Controller — Unit", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("uploadToCloudinary", () => {
    test("resolves secure_url and public_id on success", async () => {
      mockUploadStream.mockImplementationOnce((_opts, cb) =>
        new stream.Writable({
          write(_chunk, _enc, done) {
            done();
            cb(null, { secure_url: "https://cdn/img.png", public_id: "fairfare/expenses/img" });
          },
        })
      );
      const res = await uploadToCloudinary(Buffer.from("img"), "image/png");
      expect(res).toEqual({ secure_url: "https://cdn/img.png", public_id: "fairfare/expenses/img" });
    });

    test("returns null on Cloudinary error", async () => {
      mockUploadStream.mockImplementationOnce((_opts, cb) =>
        new stream.Writable({
          write(_chunk, _enc, done) {
            done();
            cb(new Error("cloudinary fail"));
          },
        })
      );
      const res = await uploadToCloudinary(Buffer.from("img"), "image/png");
      expect(res).toBeNull();
    });
  });

  describe("parseExpenseImage", () => {
    test("rejects missing file, invalid MIME, and mismatched userId", async () => {
      const r1 = makeRes();
      await parseExpenseImage({ body: {}, user: { id: "u1" } }, r1);
      expect(r1._status).toBe(400);

      const r2 = makeRes();
      await parseExpenseImage({ body: { userId: "u1" }, file: { mimetype: "text/plain" }, user: { id: "u1" } }, r2);
      expect(r2._status).toBe(400);

      const r3 = makeRes();
      await parseExpenseImage({ body: { userId: "u2" }, file: { mimetype: "image/png" }, user: { id: "u1" } }, r3);
      expect(r3._status).toBe(403);
    });

    test("parses valid JSON, handles malformed JSON regex fallback, and returns nulls on error", async () => {
      mockGenerateContent.mockResolvedValueOnce({
        response: { text: () => '```json\n{"amount": 320, "title": "Uber"}\n```' },
      });
      const r1 = makeRes();
      await parseExpenseImage(
        { body: { userId: "u1" }, file: { mimetype: "image/jpeg", buffer: Buffer.from("x") }, user: { id: "u1" } },
        r1
      );
      expect(r1._body).toEqual({ amount: 320, title: "Uber" });

      mockGenerateContent.mockResolvedValueOnce({
        response: { text: () => '{"amount": 150, "title": "Metro" broken' },
      });
      const r2 = makeRes();
      await parseExpenseImage(
        { body: { userId: "u1" }, file: { mimetype: "image/jpeg", buffer: Buffer.from("x") }, user: { id: "u1" } },
        r2
      );
      expect(r2._body).toEqual({ amount: 150, title: "Metro" });

      mockGenerateContent.mockRejectedValueOnce(new Error("Vision error"));
      const r3 = makeRes();
      await parseExpenseImage(
        { body: { userId: "u1" }, file: { mimetype: "image/png", buffer: Buffer.from("x") }, user: { id: "u1" } },
        r3
      );
      expect(r3._status).toBe(200);
      expect(r3._body).toEqual({ amount: null, title: null });
    });
  });

  describe("getUserFriendExpenses", () => {
    test("validates missing and identical ids", async () => {
      const r1 = makeRes();
      await getUserFriendExpenses({ params: { currentUserId: "u1", friendId: "" }, query: {} }, r1);
      expect(r1._status).toBe(400);

      const r2 = makeRes();
      await getUserFriendExpenses({ params: { currentUserId: "u1", friendId: "u1" }, query: {} }, r2);
      expect(r2._status).toBe(400);
    });

    test("returns paginated expenses with groupName and friend activity", async () => {
      const now = new Date("2026-01-02");
      const older = new Date("2026-01-01");
      mockExpenseFind.mockReturnValueOnce({
        populate: function () { return this; },
        sort: function () { return this; },
        limit: function () { return this; },
        lean: () => Promise.resolve([
          { _id: "e1", createdAt: now, group: { name: "Trip" } },
          { _id: "e2", createdAt: older, group: null },
        ]),
      });
      mockUserFindById.mockReturnValueOnce({
        select: () => ({ lean: () => Promise.resolve({ updatedAt: now }) }),
      });

      const res = makeRes();
      await getUserFriendExpenses({ params: { currentUserId: "u1", friendId: "u2" }, query: { limit: "1", cursor: now.toISOString() } }, res);
      expect(res._status).toBe(200);
      expect(res._body.hasMore).toBe(true);
      expect(res._body.count).toBe(1);
      expect(res._body.expenses[0].groupName).toBe("Trip");
      expect(res._body.updatedAt).toEqual(now);
    });
  });

  describe("createPersonalExpense", () => {
    test("validates required fields and max amount", async () => {
      const r1 = makeRes();
      await createPersonalExpense({ body: { amount: 10 }, user: { id: "u1" } }, r1);
      expect(r1._status).toBe(400);

      const r2 = makeRes();
      await createPersonalExpense({ body: { description: "Car", amount: 600000 }, user: { id: "u1" } }, r2);
      expect(r2._status).toBe(400);
    });

    test("saves expense and closes session", async () => {
      mockExpenseSave.mockResolvedValueOnce(undefined);
      mockUserFindByIdAndUpdate.mockResolvedValueOnce({});

      const res = makeRes();
      await createPersonalExpense({ body: { description: "Coffee", amount: 10.556 }, user: { id: "u1" } }, res);
      expect(res._status).toBe(201);
      expect(res._body.amount).toBe(10.56);
      expect(mockSession.endSession).toHaveBeenCalledTimes(1);
    });
  });

  describe("getPersonalExpenses", () => {
    test("returns structured page when limit is supplied and array otherwise", async () => {
      mockExpenseFind.mockReturnValueOnce({
        sort: function () { return this; },
        limit: function () { return this; },
        lean: () => Promise.resolve([{ title: "A", date: new Date("2026-01-01") }]),
      });
      mockExpenseAggregate.mockResolvedValueOnce([{ total: 100, count: 1 }]);

      const r1 = makeRes();
      await getPersonalExpenses({ user: { id: "507f1f77bcf86cd799439011" }, query: { limit: "2" } }, r1);
      expect(r1._status).toBe(200);
      expect(r1._body.totalSpending).toBe(100);

      mockExpenseFind.mockReturnValueOnce({
        sort: function () { return this; },
        lean: () => Promise.resolve([{ title: "B" }]),
      });
      mockExpenseAggregate.mockResolvedValueOnce([]);

      const r2 = makeRes();
      await getPersonalExpenses({ user: { id: "507f1f77bcf86cd799439011" }, query: {} }, r2);
      expect(r2._status).toBe(200);
      expect(r2._body).toEqual([{ title: "B" }]);
    });
  });

  describe("deletePersonalExpense & updatePersonalExpense", () => {
    test("deletePersonalExpense returns 404 when not found and 200 when deleted", async () => {
      mockExpenseFindOne.mockResolvedValueOnce(null);
      const r1 = makeRes();
      await deletePersonalExpense({ params: { id: "e1" }, user: { id: "u1" } }, r1);
      expect(r1._status).toBe(404);

      mockExpenseFindOne.mockResolvedValueOnce({ _id: "e1", imageId: "img1" });
      mockExpenseFindByIdAndDelete.mockResolvedValueOnce({});
      mockUserFindByIdAndUpdate.mockResolvedValueOnce({});
      mockDeleteCloudinaryImage.mockResolvedValueOnce(undefined);
      mockNotificationCreate.mockResolvedValueOnce({});

      const r2 = makeRes();
      await deletePersonalExpense({ params: { id: "e1" }, user: { id: "u1" } }, r2);
      expect(r2._status).toBe(200);
    });

    test("updatePersonalExpense updates fields and enforces max amount", async () => {
      mockExpenseFindOne.mockResolvedValueOnce(null);
      const r1 = makeRes();
      await updatePersonalExpense({ params: { id: "e1" }, user: { id: "u1" }, body: {} }, r1);
      expect(r1._status).toBe(404);

      const doc = { _id: "e1", title: "Old", amount: 10, save: jest.fn().mockResolvedValue(undefined) };
      mockExpenseFindOne.mockResolvedValueOnce(doc);
      const r2 = makeRes();
      await updatePersonalExpense({ params: { id: "e1" }, user: { id: "u1" }, body: { amount: 700000 } }, r2);
      expect(r2._status).toBe(400);

      mockExpenseFindOne.mockResolvedValueOnce(doc);
      mockNotificationCreate.mockResolvedValueOnce({});
      const r3 = makeRes();
      await updatePersonalExpense(
        { params: { id: "e1" }, user: { id: "u1" }, body: { description: "New", amount: 25, date: "2026-01-01" } },
        r3
      );
      expect(r3._status).toBe(200);
      expect(doc.title).toBe("New");
      expect(doc.amount).toBe(25);
    });
  });

  describe("deleteExpense", () => {
    test("rejects invalid id, missing expense, group expense, personal expense, and unauthorized user", async () => {
      const r1 = makeRes();
      await deleteExpense({ params: { id: "bad" }, user: { id: "u1" } }, r1);
      expect(r1._status).toBe(400);

      mockExpenseFindById.mockResolvedValueOnce(null);
      const r2 = makeRes();
      await deleteExpense({ params: { id: "507f1f77bcf86cd799439011" }, user: { id: "u1" } }, r2);
      expect(r2._status).toBe(404);

      mockExpenseFindById.mockResolvedValueOnce({ group: "g1", owedBy: [] });
      const r3 = makeRes();
      await deleteExpense({ params: { id: "507f1f77bcf86cd799439011" }, user: { id: "u1" } }, r3);
      expect(r3._status).toBe(400);

      mockExpenseFindById.mockResolvedValueOnce({ paidBy: "u1", owedBy: [{ user: "u1", amount: 10 }] });
      const r4 = makeRes();
      await deleteExpense({ params: { id: "507f1f77bcf86cd799439011" }, user: { id: "u1" } }, r4);
      expect(r4._status).toBe(400);

      mockExpenseFindById.mockResolvedValueOnce({ paidBy: "u1", owedBy: [{ user: "u2", amount: 10 }] });
      const r5 = makeRes();
      await deleteExpense({ params: { id: "507f1f77bcf86cd799439011" }, user: { id: "u3" } }, r5);
      expect(r5._status).toBe(403);
    });
  });
});
