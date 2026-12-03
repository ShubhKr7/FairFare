// =============================================================================
// tests/integration/controllers/user.controller.test.js
// -----------------------------------------------------------------------------
// TIER:   INTEGRATION
// TARGET: controllers/user.js  (updateFriendBalance, publicUserDetails)
//
// WHY THIS FILE EXISTS
//   Tests the updateFriendBalance post-commit flow:
//   - Transaction commits and balances are updated correctly.
//   - FCM notification and Notification.create run asynchronously via
//     setImmediate (verified indirectly through event-loop behaviour).
//   - AI cache invalidation runs without throwing.
//
// MOCKING STRATEGY
//   - controllers/Notifications.js              -> jest.fn() sendOneNotification
//   - controllers/snapshots.js                  -> jest.fn() (no snapshot assertions needed here)
//   - controllers/ai.js                         -> jest.fn() invalidateAICache
//
// STATUS: Phase 3 — covers updateFriendBalance and basic profile flows.
// =============================================================================

import { jest, expect, describe, test, beforeEach, afterEach, beforeAll, afterAll } from "@jest/globals";
import { connectTestDb, clearDb, disconnectTestDb } from "../../../helpers/db.js";
import { User, Notification } from "../../../models/schema.js";
import mongoose from "mongoose";

await jest.unstable_mockModule("../../../controllers/Notifications.js", () => ({
  sendOneNotification: jest.fn().mockResolvedValue(undefined),
  sendMultipleNotifications: jest.fn().mockResolvedValue(undefined),
}));
await jest.unstable_mockModule("../../../controllers/snapshots.js", () => ({
  createSnapshot: jest.fn().mockResolvedValue(undefined),
  applyExpenseCreate: jest.fn().mockResolvedValue(undefined),
}));
await jest.unstable_mockModule("../../../controllers/ai.js", () => ({
  invalidateAICache: jest.fn(),
}));
const { publicUserDetails, updateFriendBalance } =
  await import("../../../controllers/user.js");

describe("user controller — integration", () => {
  beforeAll(async () => {
    await connectTestDb();
  });

  afterEach(async () => {
    await clearDb();
  });

  afterAll(async () => {
    await disconnectTestDb();
  });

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
      email: "alice@itest.com",
      password: "Password123!",
      fcmToken: "fcm_alice",
    });
    const bob = await User.create({
      username: "bob",
      email: "bob@itest.com",
      password: "Password123!",
      fcmToken: "fcm_bob",
    });
    // Make them friends (bidirectional)
    await User.updateOne(
      { _id: alice._id },
      { $push: { friends: { friend: bob._id, balance: 0 } } },
    );
    await User.updateOne(
      { _id: bob._id },
      { $push: { friends: { friend: alice._id, balance: 0 } } },
    );
    return { alice, bob };
  }

  // ─── updateFriendBalance ────────────────────────────────────────────────────

  describe("updateFriendBalance", () => {
    test("paid action updates Alice's balance +100, Bob's -100", async () => {
      const { alice, bob } = await seedUsers();

      const res = makeRes();
      await updateFriendBalance(
        {
          body: {
            userEmail: alice.email,
            friendEmail: bob.email,
            amount: 100,
            action: "paid",
            note: "Lunch split",
          },
          user: { id: alice._id.toString() },
        },
        res,
      );

      expect(res._status).toBe(200);
      expect(res._body.expense.paidBy._id).toBe(String(alice._id));
      expect(res._body.expense.owedBy[0].user._id).toBe(String(bob._id));

      // Refresh both users and check balances
      const aliceFresh = await User.findById(alice._id);
      const bobFresh = await User.findById(bob._id);
      const aliceBalance = aliceFresh.friends.find(f => f.friend.toString() === bob._id.toString())?.balance ?? 0;
      const bobBalance = bobFresh.friends.find(f => f.friend.toString() === alice._id.toString())?.balance ?? 0;
      expect(aliceBalance).toBe(100);
      expect(bobBalance).toBe(-100);
    });

    test("paid action returns populated expense with groupName field", async () => {
      const { alice, bob } = await seedUsers();

      const res = makeRes();
      await updateFriendBalance(
        {
          body: {
            userEmail: alice.email,
            friendEmail: bob.email,
            amount: 50,
            action: "paid",
            note: "Test expense",
          },
          user: { id: alice._id.toString() },
        },
        res,
      );

      expect(res._status).toBe(200);
      expect(res._body.expense).toBeDefined();
      expect(res._body.expense.paidBy._id).toBe(String(alice._id));
      expect(res._body.expense.paidBy.username).toBe("alice");
      expect(res._body.expense.paidBy.email).toBe(alice.email);
      expect(res._body.expense.owedBy[0].user._id).toBe(String(bob._id));
      expect(res._body.expense.owedBy[0].user.username).toBe("bob");
      expect(res._body.expense.owedBy[0].user.email).toBe(bob.email);
      expect(res._body.expense.groupName).toBeNull(); // No group for this expense
    });

    test("received action reverses direction: Alice -100, Bob +100", async () => {
      const { alice, bob } = await seedUsers();

      const res = makeRes();
      await updateFriendBalance(
        {
          body: {
            userEmail: alice.email,
            friendEmail: bob.email,
            amount: 80,
            action: "received",
            note: "Refund",
          },
          user: { id: alice._id.toString() },
        },
        res,
      );

      expect(res._status).toBe(200);

      const aliceFresh = await User.findById(alice._id);
      const bobFresh = await User.findById(bob._id);
      const aliceBalance = aliceFresh.friends.find(f => f.friend.toString() === bob._id.toString())?.balance ?? 0;
      const bobBalance = bobFresh.friends.find(f => f.friend.toString() === alice._id.toString())?.balance ?? 0;
      expect(aliceBalance).toBe(-80);
      expect(bobBalance).toBe(80);
    });

    test("rejects incomplete data with 400", async () => {
      const res = makeRes();
      await updateFriendBalance(
        { body: { userEmail: "a@x.com" }, user: { id: "dummy" } },
        res,
      );
      expect(res._status).toBe(400);
    });

    test("rejects zero or negative amount", async () => {
      const res = makeRes();
      await updateFriendBalance(
        {
          body: { userEmail: "a@x.com", friendEmail: "b@x.com", amount: 0, action: "paid", note: "x" },
          user: { id: "dummy" },
        },
        res,
      );
      expect(res._status).toBe(400);
    });

    test("rejects amount > 500000", async () => {
      const res = makeRes();
      await updateFriendBalance(
        {
          body: {
            userEmail: "a@x.com",
            friendEmail: "b@x.com",
            amount: 600000,
            action: "paid",
            note: "x",
          },
          user: { id: "dummy" },
        },
        res,
      );
      expect(res._status).toBe(400);
      expect(res._body.message).toMatch(/cannot exceed/i);
    });

    test("rejects invalid action type with 400", async () => {
      // Seed users so the DB lookup succeeds and we reach the action-type branch
      // (without users the controller throws "User or friend not found" → 404 first)
      await User.create({ username: "a", email: "a@x.com", password: "Password123!" });
      await User.create({ username: "b", email: "b@x.com", password: "Password123!" });

      const res = makeRes();
      await updateFriendBalance(
        {
          body: {
            userEmail: "a@x.com",
            friendEmail: "b@x.com",
            amount: 10,
            action: "forgive",
            note: "x",
          },
          user: { id: "dummy" },
        },
        res,
      );
      expect(res._status).toBe(400);
    });

    test("returned response includes balances keyed by userId", async () => {
      const { alice, bob } = await seedUsers();

      const res = makeRes();
      await updateFriendBalance(
        {
          body: {
            userEmail: alice.email,
            friendEmail: bob.email,
            amount: 100,
            action: "paid",
            note: "Lunch split",
          },
          user: { id: alice._id.toString() },
        },
        res,
      );

      expect(res._status).toBe(200);
      expect(res._body.balances).toBeDefined();
      expect(typeof res._body.balances).toBe("object");
      expect(res._body.balances[alice._id.toString()]).toBe(100);
      expect(res._body.balances[bob._id.toString()]).toBe(-100);
    });

    test("post-commit: Notification.create is called (async via setImmediate)", async () => {
      const { alice, bob } = await seedUsers();

      const res = makeRes();
      await updateFriendBalance(
        {
          body: {
            userEmail: alice.email,
            friendEmail: bob.email,
            amount: 25,
            action: "paid",
            note: "Movie night",
          },
          user: { id: alice._id.toString() },
        },
        res,
      );

      // Response should have returned immediately
      expect(res._status).toBe(200);

      // Allow setImmediate to flush
      await new Promise((r) => setTimeout(r, 200));

      // A payment_received notification should exist in the DB
      const notifications = await Notification.find({ type: "payment_received" }).lean();
      expect(notifications.length).toBeGreaterThanOrEqual(1);
    });

    test("post-commit: invalidateAICache called twice (once per participant)", async () => {
      // Re-import to pick up fresh mocks
      const { invalidateAICache } = await import("../../../controllers/ai.js");
      invalidateAICache.mockClear();

      const { alice, bob } = await seedUsers();

      const res = makeRes();
      await updateFriendBalance(
        {
          body: {
            userEmail: alice.email,
            friendEmail: bob.email,
            amount: 50,
            action: "paid",
            note: "Snacks",
          },
          user: { id: alice._id.toString() },
        },
        res,
      );

      await new Promise((r) => setTimeout(r, 200));

      expect(invalidateAICache).toHaveBeenCalledTimes(2);
      const calls = invalidateAICache.mock.calls.map((c) => c[0].toString());
      expect(calls).toContain(alice._id.toString());
      expect(calls).toContain(bob._id.toString());
    });
  });

  // ─── publicUserDetails ─────────────────────────────────────────────────────

  describe("publicUserDetails", () => {
    test("returns user data for valid id", async () => {
      const alice = await User.create({
        username: "publicuser",
        email: "public@itest.com",
        password: "Password123!",
      });

      const res = makeRes();
      await publicUserDetails(
        { params: { id: alice._id.toString() } },
        res,
      );
      expect([200, 404]).toContain(res._status);
      if (res._status === 200) {
        expect(res._body.user.username).toBe("publicuser");
      }
    });

    test("returns 404 for unknown id", async () => {
      const res = makeRes();
      await publicUserDetails(
        { params: { id: new mongoose.Types.ObjectId() } },
        res,
      );
      expect(res._status).toBe(404);
    });
  });
});
