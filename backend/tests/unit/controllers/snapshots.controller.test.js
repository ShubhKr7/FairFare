// =============================================================================
// tests/unit/controllers/snapshots.controller.test.js
// -----------------------------------------------------------------------------
// TIER:   UNIT
// TARGET: controllers/snapshots.js
// Pure unit tests with mocked Mongoose models and invalidateAICache.
// =============================================================================

import { jest, expect, describe, test, beforeEach } from "@jest/globals";

const mockUserFindById = jest.fn();
const mockGroupFind = jest.fn();
const mockExpenseAggregate = jest.fn();
const mockExpenseFind = jest.fn();
const mockSnapshotFindOne = jest.fn();
const mockInvalidateAICache = jest.fn();
const mockSnapshotSave = jest.fn();

function MockSnapshot(doc) {
  Object.assign(this, doc);
  this.version = doc.version ?? 0;
  this.save = mockSnapshotSave.mockImplementation(async () => this);
}
MockSnapshot.findOne = mockSnapshotFindOne;

await jest.unstable_mockModule("mongoose", () => ({
  default: {
    Types: {
      ObjectId: function ObjectId(id) {
        this.id = id;
        this.toString = () => String(id);
      },
    },
  },
}));

await jest.unstable_mockModule("../../../models/schema.js", () => ({
  User: { findById: mockUserFindById },
  Group: { find: mockGroupFind },
  Expense: {
    aggregate: mockExpenseAggregate,
    find: mockExpenseFind,
  },
  UserFinancialSnapshot: MockSnapshot,
}));

await jest.unstable_mockModule("../../../controllers/ai.js", () => ({
  invalidateAICache: mockInvalidateAICache,
}));

const {
  createSnapshot,
  buildFullSnapshot,
  applyExpenseCreate,
  applyExpenseDelete,
  applyExpenseUpdate,
} = await import("../../../controllers/snapshots.js");

describe("Snapshots Controller — Unit", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  function stubEmptyFullBuild(friends = []) {
    mockExpenseAggregate.mockResolvedValueOnce([]);
    mockGroupFind.mockReturnValueOnce({ lean: () => Promise.resolve([]) });
    mockUserFindById.mockReturnValueOnce({
      populate: () => ({ lean: () => Promise.resolve({ friends }) }),
    });
  }

  describe("createSnapshot", () => {
    test("throws when user is not found", async () => {
      mockUserFindById.mockReturnValueOnce({ lean: () => Promise.resolve(null) });
      await expect(createSnapshot("u-missing")).rejects.toThrow("User not found");
    });

    test("creates a new snapshot when none exists", async () => {
      mockUserFindById.mockReturnValueOnce({
        lean: () => Promise.resolve({ _id: "u1", username: "alice", groups: ["g1"], upiId: "a@upi" }),
      });
      mockSnapshotFindOne.mockResolvedValueOnce(null);
      stubEmptyFullBuild();

      const snap = await createSnapshot("u1");
      expect(snap.profile).toEqual({ username: "alice", groupsCount: 1, upiLinked: true });
      expect(mockSnapshotSave).toHaveBeenCalledTimes(1);
    });

    test("updates existing snapshot when one already exists", async () => {
      const existing = new MockSnapshot({ userId: "u1", groups: [], friends: [] });
      mockUserFindById.mockReturnValueOnce({
        lean: () => Promise.resolve({ _id: "u1", username: "alice2", groups: [], upiId: "" }),
      });
      mockSnapshotFindOne.mockResolvedValueOnce(existing);
      stubEmptyFullBuild();

      const snap = await createSnapshot("u1");
      expect(snap.profile).toEqual({ username: "alice2", groupsCount: 0, upiLinked: false });
      expect(mockSnapshotSave).toHaveBeenCalledTimes(1);
    });
  });

  describe("buildFullSnapshot", () => {
    test("initializes missing spending, converts plain object to Map, aggregates categories and groups, and filters self-friend", async () => {
      const snap = { spending: { totalSpend: 0, categoryTotals: { Old: 5 } } };
      mockExpenseAggregate.mockResolvedValueOnce([
        { _id: "Food", total: 100 },
        { _id: null, total: 25 },
      ]);
      mockGroupFind.mockReturnValueOnce({
        lean: () => Promise.resolve([{ _id: "g1", name: "Trip" }]),
      });
      mockExpenseFind.mockReturnValueOnce({
        lean: () => Promise.resolve([
          { amount: 60, paidBy: "u1", category: "Food" },
          { amount: 40, paidBy: "u2", category: "Travel" },
        ]),
      });
      mockUserFindById.mockReturnValueOnce({
        populate: () => ({
          lean: () => Promise.resolve({
            friends: [
              { friend: { _id: "u1", username: "self" }, balance: 99 },
              { friend: { _id: "u2", username: "bob" }, balance: 50 },
            ],
          }),
        }),
      });

      await buildFullSnapshot(snap, "u1");
      expect(snap.spending.totalSpend).toBe(125);
      expect(snap.spending.categoryTotals.get("Food")).toBe(100);
      expect(snap.spending.categoryTotals.get("Uncategorized")).toBe(25);
      expect(snap.groups[0].yourTotalSpend).toBe(60);
      expect(snap.groups[0].groupTotal).toBe(100);
      expect(snap.friends).toEqual([{ friendId: "u2", friendName: "bob", netBalance: 50 }]);
    });

    test("handles rejected User.findById cleanly", async () => {
      const snap = {};
      mockExpenseAggregate.mockResolvedValueOnce([]);
      mockGroupFind.mockReturnValueOnce({ lean: () => Promise.resolve([]) });
      mockUserFindById.mockReturnValueOnce({
        populate: () => ({ lean: () => Promise.reject(new Error("fail")) }),
      });

      await buildFullSnapshot(snap, "u1");
      expect(snap.friends).toEqual([]);
      expect(snap.spending.categoryTotals).toBeInstanceOf(Map);
    });
  });

  describe("applyExpenseCreate / Delete / Update", () => {
    test("applyExpenseCreate rebuilds existing snapshot and invalidates AI cache", async () => {
      const existing = new MockSnapshot({
        userId: "u1",
        spending: { totalSpend: 0, categoryTotals: new Map() },
        groups: [],
        friends: [],
        version: 2,
      });
      mockSnapshotFindOne.mockResolvedValueOnce(existing);
      stubEmptyFullBuild();

      await applyExpenseCreate({ paidBy: "u1", owedBy: [] });
      expect(existing.version).toBe(3);
      expect(mockInvalidateAICache).toHaveBeenCalledWith("u1");
    });

    test("applyExpenseDelete deletes expense and skips missing user when snapshot absent", async () => {
      const deleteOne = jest.fn().mockResolvedValue(undefined);
      mockSnapshotFindOne.mockResolvedValueOnce(null);
      mockUserFindById.mockReturnValueOnce({ lean: () => Promise.resolve(null) });

      await applyExpenseDelete({ paidBy: "u-gone", owedBy: [], deleteOne });
      expect(deleteOne).toHaveBeenCalledTimes(1);
    });

    test("applyExpenseUpdate returns early on null arguments and rebuilds existing snapshots", async () => {
      await applyExpenseUpdate(null, null);
      expect(mockSnapshotFindOne).not.toHaveBeenCalled();

      const existing = new MockSnapshot({
        userId: "u1",
        spending: { totalSpend: 0, categoryTotals: new Map() },
        groups: [],
        friends: [],
        version: 0,
      });
      mockSnapshotFindOne.mockResolvedValueOnce(existing);
      stubEmptyFullBuild();

      await applyExpenseUpdate({ paidBy: { _id: "u1" }, owedBy: [] }, { paidBy: "u1", owedBy: [] });
      expect(existing.version).toBe(1);
      expect(mockInvalidateAICache).toHaveBeenCalledWith("u1");
    });
  });
});
