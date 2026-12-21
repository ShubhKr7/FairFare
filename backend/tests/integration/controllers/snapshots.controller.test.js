// =============================================================================
// tests/integration/controllers/snapshots.controller.test.js
// -----------------------------------------------------------------------------
// TIER:   INTEGRATION
// TARGET: controllers/snapshots.js (createSnapshot, buildFullSnapshot, applyExpenseCreate, applyExpenseDelete, applyExpenseUpdate)
// =============================================================================

import { jest, expect, describe, test, beforeEach, afterEach, beforeAll, afterAll } from "@jest/globals";
import mongoose from "mongoose";
import { connectTestDb, clearDb, disconnectTestDb } from "../../../helpers/db.js";
import { User, Expense, Group, UserFinancialSnapshot } from "../../../models/schema.js";
import {
  createSnapshot,
  buildFullSnapshot,
  applyExpenseCreate,
  applyExpenseDelete,
  applyExpenseUpdate,
} from "../../../controllers/snapshots.js";

describe("Snapshots Controller — Integration", () => {
  beforeAll(async () => {
    await connectTestDb();
  }, 60000);

  beforeEach(async () => {
    await clearDb();
    jest.clearAllMocks();
  });

  afterAll(async () => {
    await disconnectTestDb();
  });

  describe("createSnapshot", () => {
    test("throws when user does not exist", async () => {
      const fakeId = new mongoose.Types.ObjectId();
      await expect(createSnapshot(fakeId)).rejects.toThrow("User not found");
    });

    test("creates or updates a financial snapshot for a user", async () => {
      const user = await User.create({
        username: "snapshot_user",
        email: "snapshot@test.com",
        password: "Password123!",
      });

      // Create an expense where user paid
      await Expense.create({
        title: "Test",
        amount: 50,
        paidBy: user._id,
        owedBy: [{ user: user._id, amount: 50 }],
      });

      const snapshot = await createSnapshot(user._id);

      expect(snapshot).toBeDefined();
      expect(snapshot.userId.toString()).toBe(user._id.toString());
      expect(snapshot.spending).toBeDefined();
      expect(snapshot.spending.totalSpend).toBe(50);
      expect(snapshot.spending.categoryTotals).toBeDefined();

      // Verify it's persisted in DB
      const found = await UserFinancialSnapshot.findOne({ userId: user._id });
      expect(found).toBeDefined();
      expect(found._id.toString()).toBe(snapshot._id.toString());
    });

    test("updates existing snapshot if it already exists", async () => {
      const user = await User.create({
        username: "snapshot_user2",
        email: "snapshot2@test.com",
        password: "Password123!",
      });

      // Create an expense where user paid
      await Expense.create({
        title: "Test",
        amount: 50,
        paidBy: user._id,
        owedBy: [{ user: user._id, amount: 50 }],
      });

      const snap1 = await createSnapshot(user._id);
      snap1.spending.totalSpend = 100;
      await snap1.save();

      const snap2 = await createSnapshot(user._id);
      expect(snap2._id.toString()).toBe(snap1._id.toString());
    });
  });

  describe("buildFullSnapshot", () => {
    test("calculates financial totals correctly based on expenses and friends", async () => {
      const u1 = await User.create({ username: "u1", email: "u1@test.com", password: "Password123!" });
      const u2 = await User.create({ username: "u2", email: "u2@test.com", password: "Password123!" });

      // Add u2 as u1's friend with a balance
      await User.updateOne(
        { _id: u1._id },
        { $push: { friends: { friend: u2._id, balance: 50 } } }
      );
      await User.updateOne(
        { _id: u2._id },
        { $push: { friends: { friend: u1._id, balance: -50 } } }
      );

      // Create an expense where u1 paid 100
      const expense = await Expense.create({
        title: "Dinner",
        amount: 100,
        paidBy: u1._id,
        owedBy: [
          { user: u1._id, amount: 50 },
          { user: u2._id, amount: 50 },
        ],
      });

      // createSnapshot calls buildFullSnapshot internally, so we just need a snapshot
      let snap1 = await UserFinancialSnapshot.create({
        userId: u1._id,
        spending: { totalSpend: 0, categoryTotals: new Map() },
        friends: [],
        groups: [],
      });

      // buildFullSnapshot is async and mutates in place
      await buildFullSnapshot(snap1, u1._id);

      expect(snap1).toBeDefined();
      // u1 paid 100 total, so totalSpend should be 100
      expect(snap1.spending.totalSpend).toBe(100);
      expect(snap1.spending.categoryTotals).toBeDefined();
      expect(snap1.spending.categoryTotals.get("Uncategorized")).toBe(100);

      // Friends should have u2 with balance
      expect(snap1.friends.length).toBe(1);
      expect(snap1.friends[0].friendId.toString()).toBe(u2._id.toString());
      expect(snap1.friends[0].friendName).toBe("u2");
      expect(snap1.friends[0].netBalance).toBe(50);

      // Now check u2's snapshot
      let snap2 = await UserFinancialSnapshot.create({
        userId: u2._id,
        spending: { totalSpend: 0, categoryTotals: new Map() },
        friends: [],
        groups: [],
      });

      await buildFullSnapshot(snap2, u2._id);
      // u2 has no expenses where they paid, so totalSpend should be 0
      expect(snap2.spending.totalSpend).toBe(0);
      expect(snap2.friends.length).toBe(1);
      expect(snap2.friends[0].friendId.toString()).toBe(u1._id.toString());
      expect(snap2.friends[0].friendName).toBe("u1");
      expect(snap2.friends[0].netBalance).toBe(-50);
    });

    test("includes groups when group is specified", async () => {
      const u1 = await User.create({ username: "g_u1", email: "gu1@test.com", password: "Password123!" });
      const u2 = await User.create({ username: "g_u2", email: "gu2@test.com", password: "Password123!" });
      const group = await Group.create({ name: "Trip", members: [u1._id, u2._id] });

      // Create expense with explicit category to avoid null category issue
      await Expense.create({
        title: "Hotel",
        amount: 200,
        paidBy: u1._id,
        category: "Travel",
        group: group._id,
        owedBy: [
          { user: u1._id, amount: 100 },
          { user: u2._id, amount: 100 },
        ],
      });

      let snap1 = await UserFinancialSnapshot.create({
        userId: u1._id,
        spending: { totalSpend: 0, categoryTotals: new Map() },
        friends: [],
        groups: [],
      });

      await buildFullSnapshot(snap1, u1._id);

      expect(snap1.groups.length).toBe(1);
      expect(snap1.groups[0].groupId.toString()).toBe(group._id.toString());
      expect(snap1.groups[0].yourTotalSpend).toBe(200);
      expect(snap1.groups[0].groupTotal).toBe(200);
      expect(snap1.groups[0].groupName).toBe("Trip");
      expect(snap1.groups[0].topCategory).toBe("Travel");
    });

    test("handles user with no expenses gracefully", async () => {
      const u1 = await User.create({ username: "lonely", email: "lonely@test.com", password: "Password123!" });
      let snap = await UserFinancialSnapshot.create({
        userId: u1._id,
        spending: { totalSpend: 0, categoryTotals: new Map() },
        friends: [],
        groups: [],
      });

      await buildFullSnapshot(snap, u1._id);
      expect(snap.spending.totalSpend).toBe(0);
      expect(snap.spending.categoryTotals.size).toBe(0);
      expect(snap.friends.length).toBe(0);
      expect(snap.groups.length).toBe(0);
    });

    test("initializes missing spending, converts plain-object categoryTotals to Map, and accepts string userId", async () => {
      const u1 = await User.create({ username: "init_u1", email: "init_u1@test.com", password: "Password123!" });
      const snap = {};
      await buildFullSnapshot(snap, u1._id.toString());
      expect(snap.spending.categoryTotals).toBeInstanceOf(Map);
      expect(snap.groups).toEqual([]);
      expect(snap.friends).toEqual([]);

      const snapWithObj = { spending: { totalSpend: 0, categoryTotals: { Food: 20 } } };
      await buildFullSnapshot(snapWithObj, u1._id.toString());
      expect(snapWithObj.spending.categoryTotals).toBeInstanceOf(Map);
      expect(snapWithObj.spending.categoryTotals.get("Food")).toBe(20);
    });

    test("accumulates multiple group expenses including ones paid by another member and filters self-friend", async () => {
      const u1 = await User.create({ username: "grp_m1", email: "grpm1@test.com", password: "Password123!" });
      const u2 = await User.create({ username: "grp_m2", email: "grpm2@test.com", password: "Password123!" });
      await User.updateOne(
        { _id: u1._id },
        {
          $push: {
            friends: {
              $each: [
                { friend: u1._id, balance: 10 },
                { friend: u2._id, balance: 30 },
              ],
            },
          },
        }
      );

      const group = await Group.create({ name: "Mountains", members: [u1._id, u2._id] });
      await Expense.create({
        title: "Snacks",
        amount: 50,
        paidBy: u1._id,
        category: "Food",
        group: group._id,
        owedBy: [{ user: u2._id, amount: 25 }],
      });
      await Expense.create({
        title: "Drinks",
        amount: 30,
        paidBy: u1._id,
        category: "Food",
        group: group._id,
        owedBy: [{ user: u2._id, amount: 15 }],
      });
      await Expense.create({
        title: "Train",
        amount: 40,
        paidBy: u1._id,
        category: "Travel",
        group: group._id,
        owedBy: [{ user: u2._id, amount: 20 }],
      });
      await Expense.create({
        title: "Cab",
        amount: 100,
        paidBy: u2._id,
        category: "Travel",
        group: group._id,
        owedBy: [{ user: u1._id, amount: 50 }],
      });

      const snap = { spending: { totalSpend: 0, categoryTotals: new Map() }, groups: [], friends: [] };
      await buildFullSnapshot(snap, u1._id);

      expect(snap.groups[0].yourTotalSpend).toBe(120);
      expect(snap.groups[0].groupTotal).toBe(220);
      expect(snap.groups[0].topCategory).toBe("Food");
      expect(snap.friends).toHaveLength(1);
      expect(snap.friends[0].friendId.toString()).toBe(u2._id.toString());
    });

    test("handles rejected User.findById gracefully in buildFullSnapshot", async () => {
      const u1 = await User.create({ username: "err_u1", email: "erru1@test.com", password: "Password123!" });
      const spy = jest.spyOn(User, "findById").mockReturnValueOnce({
        populate: () => ({
          lean: () => Promise.reject(new Error("DB lookup failed")),
        }),
      });

      const snap = { spending: { totalSpend: 0, categoryTotals: new Map() }, groups: [], friends: [] };
      await buildFullSnapshot(snap, u1._id);
      expect(snap.friends).toEqual([]);
      spy.mockRestore();
    });

    test("handles null categoryTotals and missing user gracefully", async () => {
      const fakeId = new mongoose.Types.ObjectId();
      const snap = { spending: { totalSpend: 0, categoryTotals: null } };
      await buildFullSnapshot(snap, fakeId);
      expect(snap.spending.categoryTotals).toBeInstanceOf(Map);
      expect(snap.friends).toEqual([]);
    });
  });

  describe("applyExpenseCreate", () => {
    test("updates snapshots for users involved in a new expense", async () => {
      const u1 = await User.create({ username: "ac_u1", email: "acu1@test.com", password: "Password123!" });
      const u2 = await User.create({ username: "ac_u2", email: "acu2@test.com", password: "Password123!" });

      // Create an expense where u1 paid 60, split between u1 and u2
      const expense = await Expense.create({
        title: "Lunch",
        amount: 60,
        paidBy: u1._id,
        owedBy: [
          { user: u1._id, amount: 30 },
          { user: u2._id, amount: 30 },
        ],
      });

      await applyExpenseCreate(expense);

      const snap1 = await UserFinancialSnapshot.findOne({ userId: u1._id });
      const snap2 = await UserFinancialSnapshot.findOne({ userId: u2._id });

      // u1 paid 60, so totalSpend should be 60
      expect(snap1.spending.totalSpend).toBe(60);
      // u2 didn't pay anything, so totalSpend should be 0
      expect(snap2.spending.totalSpend).toBe(0);
    });

    test("rebuilds existing snapshots and increments version on applyExpenseCreate", async () => {
      const u1 = await User.create({ username: "ac_exist1", email: "acexist1@test.com", password: "Password123!" });
      const u2 = await User.create({ username: "ac_exist2", email: "acexist2@test.com", password: "Password123!" });

      const initialSnap1 = await createSnapshot(u1._id);
      const initialSnap2 = await createSnapshot(u2._id);

      const expense = await Expense.create({
        title: "Brunch",
        amount: 120,
        category: "Food",
        paidBy: u1._id,
        owedBy: [{ user: u2._id, amount: 60 }],
      });

      await applyExpenseCreate(expense);

      const updatedSnap1 = await UserFinancialSnapshot.findOne({ userId: u1._id });
      const updatedSnap2 = await UserFinancialSnapshot.findOne({ userId: u2._id });
      expect(updatedSnap1.spending.totalSpend).toBe(120);
      expect(updatedSnap1.version).toBe(initialSnap1.version + 1);
      expect(updatedSnap2.version).toBe(initialSnap2.version + 1);
    });

    test("handles expense with settled status or no splits gracefully", async () => {
      const u1 = await User.create({ username: "ac_u3", email: "acu3@test.com", password: "Password123!" });

      // Create a minimal expense with title only
      const expense = await Expense.create({
        title: "Minimal",
        amount: 10,
        paidBy: u1._id,
        owedBy: [],
      });

      // Should not throw
      await expect(applyExpenseCreate(expense)).resolves.not.toThrow();
    });
  });

  describe("applyExpenseDelete", () => {
    test("rebuilds snapshots when an expense is deleted", async () => {
      const u1 = await User.create({ username: "ad_u1", email: "adu1@test.com", password: "Password123!" });
      const u2 = await User.create({ username: "ad_u2", email: "adu2@test.com", password: "Password123!" });

      const expense = await Expense.create({
        title: "Taxi",
        amount: 40,
        paidBy: u1._id,
        owedBy: [
          { user: u1._id, amount: 20 },
          { user: u2._id, amount: 20 },
        ],
      });

      await Expense.deleteOne({ _id: expense._id });
      await applyExpenseDelete(expense);

      // Verify after delete - snapshots should be rebuilt with no expenses
      const snap1 = await UserFinancialSnapshot.findOne({ userId: u1._id });
      const snap2 = await UserFinancialSnapshot.findOne({ userId: u2._id });

      expect(snap1.spending.totalSpend).toBe(0);
      expect(snap2.spending.totalSpend).toBe(0);
    });

    test("rebuilds existing snapshots and increments version on applyExpenseDelete", async () => {
      const u1 = await User.create({ username: "ad_exist1", email: "adexist1@test.com", password: "Password123!" });
      const u2 = await User.create({ username: "ad_exist2", email: "adexist2@test.com", password: "Password123!" });

      const expense = await Expense.create({
        title: "Movie",
        amount: 200,
        paidBy: u1._id,
        owedBy: [{ user: u2._id, amount: 100 }],
      });

      const snap1Before = await createSnapshot(u1._id);
      expect(snap1Before.spending.totalSpend).toBe(200);

      await Expense.deleteOne({ _id: expense._id });
      await applyExpenseDelete(expense);

      const snap1After = await UserFinancialSnapshot.findOne({ userId: u1._id });
      expect(snap1After.spending.totalSpend).toBe(0);
      expect(snap1After.version).toBe(snap1Before.version + 1);
    });

    test("skips missing user when snapshot does not exist on applyExpenseDelete", async () => {
      const fakeUserId = new mongoose.Types.ObjectId();
      const expense = {
        paidBy: fakeUserId,
        owedBy: [],
      };

      await expect(applyExpenseDelete(expense)).resolves.not.toThrow();
    });

    test("handles deleted expense with missing splits gracefully", async () => {
      const u1 = await User.create({ username: "ad_u3", email: "adu3@test.com", password: "Password123!" });

      // Create a minimal expense with title only
      const expense = await Expense.create({
        title: "Minimal",
        amount: 10,
        paidBy: u1._id,
        owedBy: [],
      });

      await Expense.deleteOne({ _id: expense._id });
      await expect(applyExpenseDelete(expense)).resolves.not.toThrow();
    });
  });

  describe("applyExpenseUpdate", () => {
    test("updates snapshots when an expense is modified", async () => {
      const u1 = await User.create({ username: "au_u1", email: "auu1@test.com", password: "Password123!" });
      const u2 = await User.create({ username: "au_u2", email: "auu2@test.com", password: "Password123!" });

      const oldExpense = await Expense.create({
        title: "Coffee",
        amount: 10,
        paidBy: u1._id,
        owedBy: [
          { user: u1._id, amount: 5 },
          { user: u2._id, amount: 5 },
        ],
      });

      // Apply update (rebuilds from old expense state)
      await applyExpenseUpdate(oldExpense, oldExpense);

      const snap1 = await UserFinancialSnapshot.findOne({ userId: u1._id });
      // u1 paid 10, so totalSpend should be 10
      expect(snap1.spending.totalSpend).toBe(10);
    });

    test("rebuilds existing snapshots and supports populated paidBy/owedBy objects", async () => {
      const u1 = await User.create({ username: "au_pop1", email: "aupop1@test.com", password: "Password123!" });
      const u2 = await User.create({ username: "au_pop2", email: "aupop2@test.com", password: "Password123!" });
      const snap1Before = await createSnapshot(u1._id);

      await Expense.create({
        title: "Dinner",
        amount: 300,
        paidBy: u1._id,
        owedBy: [{ user: u2._id, amount: 150 }],
      });

      const oldExp = { paidBy: { _id: u1._id }, owedBy: [{ user: { _id: u2._id } }] };
      const newExp = { paidBy: { _id: u1._id }, owedBy: [{ user: { _id: u2._id } }] };

      await applyExpenseUpdate(oldExp, newExp);

      const snap1After = await UserFinancialSnapshot.findOne({ userId: u1._id });
      expect(snap1After.spending.totalSpend).toBe(300);
      expect(snap1After.version).toBe(snap1Before.version + 1);
    });

    test("logs and swallows createSnapshot error when user is missing in applyExpenseUpdate", async () => {
      const consoleErrorSpy = jest.spyOn(console, "error").mockImplementation(() => { });
      const missingUserId = new mongoose.Types.ObjectId();
      const exp = { paidBy: missingUserId, owedBy: [] };

      await expect(applyExpenseUpdate(exp, exp)).resolves.not.toThrow();
      expect(consoleErrorSpy).toHaveBeenCalled();
      consoleErrorSpy.mockRestore();
    });

    test("handles applyExpenseUpdate with null old or new expense gracefully", async () => {
      await expect(applyExpenseUpdate(null, null)).resolves.not.toThrow();
      await expect(applyExpenseUpdate({}, null)).resolves.not.toThrow();
    });
  });
});
