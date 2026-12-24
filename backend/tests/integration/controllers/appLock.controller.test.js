// =============================================================================
// tests/integration/controllers/appLock.controller.test.js
// -----------------------------------------------------------------------------
// TIER:   INTEGRATION
// TARGET: controllers/user.js  (getAppLockStatus, updateAppLockSettings)
//
// WHY THIS FILE EXISTS
//   Tests the WebAuthn "app lock" (fingerprint) feature added in
//   feat(auth): add WebAuthn biometric app lock with configurable idle
//   timeout. The app lock state lives on the User document:
//     appLockEnabled (bool, default false)
//     appLockCredentialId (string, default null)
//     appLockTimeout (number, default 60 seconds)
//     lastActive (Date, default null)
//
//   Controllers are called directly with a fake res (makeRes), against a
//   REAL in-memory MongoDB replica set (helpers/db.js) so schema defaults
//   behave exactly like production.
//
// MOCKING STRATEGY
//   Same module-boundary mocks as user.controller.test.js: the controller
//   module imports Notifications/snapshots/ai services whose real imports
//   touch external SDKs.
// =============================================================================

import { jest, expect, describe, test, beforeEach, afterEach, beforeAll, afterAll } from "@jest/globals";
import { connectTestDb, clearDb, disconnectTestDb } from "../../../helpers/db.js";
import { User } from "../../../models/schema.js";
import mongoose from "mongoose";

// Mock external services so importing the controller has no real side effects.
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
const { getAppLockStatus, updateAppLockSettings } =
  await import("../../../controllers/user.js");

describe("app lock — integration (controllers/user.js)", () => {
  beforeAll(async () => {
    await connectTestDb();
  });

  beforeEach(async () => {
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

  async function seedUser(overrides = {}) {
    return User.create({
      username: "applockuser",
      email: "applock@itest.com",
      password: "Password123!",
      ...overrides,
    });
  }

  // ─── getAppLockStatus ─────────────────────────────────────────────────────

  describe("getAppLockStatus", () => {
    test("returns 401 when no user is attached to the request", async () => {
      const res = makeRes();
      await getAppLockStatus({ user: undefined }, res);
      expect(res._status).toBe(401);
      expect(res._body.message).toMatch(/unauthorized/i);
    });

    test("returns 404 for a valid but unknown user id", async () => {
      const res = makeRes();
      await getAppLockStatus({ user: { id: new mongoose.Types.ObjectId().toString() } }, res);
      expect(res._status).toBe(404);
    });

    test("returns schema defaults for a fresh user", async () => {
      const user = await seedUser();

      const res = makeRes();
      await getAppLockStatus({ user: { id: user._id.toString() } }, res);

      expect(res._status).toBe(200);
      expect(res._body).toEqual({
        appLockEnabled: false,
        appLockTimeout: 60,
        appLockCredentialId: null,
        appLockPinEnc: null,
        lastActive: null,
      });
    });

    test("returns stored app lock state when set", async () => {
      const user = await seedUser();
      await User.findByIdAndUpdate(user._id, {
        appLockEnabled: true,
        appLockTimeout: 120,
        appLockCredentialId: "AQIDcredential",
        lastActive: new Date("2026-01-02T03:04:05.000Z"),
      });

      const res = makeRes();
      await getAppLockStatus({ user: { id: user._id.toString() } }, res);

      expect(res._status).toBe(200);
      expect(res._body.appLockEnabled).toBe(true);
      expect(res._body.appLockTimeout).toBe(120);
      expect(res._body.appLockCredentialId).toBe("AQIDcredential");
      expect(new Date(res._body.lastActive).toISOString()).toBe("2026-01-02T03:04:05.000Z");
    });
  });

  // ─── updateAppLockSettings ────────────────────────────────────────────────

  describe("updateAppLockSettings", () => {
    test("returns 401 when no user is attached to the request", async () => {
      const res = makeRes();
      await updateAppLockSettings({ user: undefined, body: { enabled: true } }, res);
      expect(res._status).toBe(401);
    });

    test("returns 400 when no valid fields to update", async () => {
      const user = await seedUser();

      const res = makeRes();
      await updateAppLockSettings({ user: { id: user._id.toString() }, body: {} }, res);

      expect(res._status).toBe(400);
      expect(res._body.message).toMatch(/no fields to update/i);
    });

    test("enables app lock with credential id and timeout", async () => {
      const user = await seedUser();

      const res = makeRes();
      await updateAppLockSettings(
        {
          user: { id: user._id.toString() },
          body: { enabled: true, credentialId: "AQAB", timeout: 90 },
        },
        res,
      );

      expect(res._status).toBe(200);
      expect(res._body.success).toBe(true);
      expect(res._body.appLockEnabled).toBe(true);
      expect(res._body.appLockCredentialId).toBe("AQAB");
      expect(res._body.appLockTimeout).toBe(90);

      // Verify persisted on the document
      const fresh = await User.findById(user._id).select(
        "appLockEnabled appLockCredentialId appLockTimeout"
      );
      expect(fresh.appLockEnabled).toBe(true);
      expect(fresh.appLockCredentialId).toBe("AQAB");
      expect(fresh.appLockTimeout).toBe(90);
    });

    test("disables app lock", async () => {
      const user = await seedUser();
      await User.findByIdAndUpdate(user._id, {
        appLockEnabled: true,
        appLockCredentialId: "AQAB",
        appLockTimeout: 90,
      });

      const res = makeRes();
      await updateAppLockSettings(
        { user: { id: user._id.toString() }, body: { enabled: false } },
        res,
      );

      expect(res._status).toBe(200);
      expect(res._body.appLockEnabled).toBe(false);
    });

    test("ignores a timeout below the 10s minimum", async () => {
      const user = await seedUser();
      await User.findByIdAndUpdate(user._id, { appLockTimeout: 60 });

      const res = makeRes();
      await updateAppLockSettings(
        { user: { id: user._id.toString() }, body: { enabled: true, timeout: 5 } },
        res,
      );

      expect(res._status).toBe(200);
      // enabled is applied, but the undersized timeout is dropped
      expect(res._body.appLockEnabled).toBe(true);
      expect(res._body.appLockTimeout).toBe(60);
    });

    test("returns 400 when only an invalid timeout is supplied", async () => {
      const user = await seedUser();

      const res = makeRes();
      await updateAppLockSettings(
        { user: { id: user._id.toString() }, body: { timeout: 5 } },
        res,
      );

      expect(res._status).toBe(400);
    });

    test("stores lastActive as a Date from an ISO string", async () => {
      const user = await seedUser();
      const iso = "2026-06-01T12:00:00.000Z";

      const res = makeRes();
      await updateAppLockSettings(
        { user: { id: user._id.toString() }, body: { lastActive: iso } },
        res,
      );

      expect(res._status).toBe(200);
      expect(new Date(res._body.lastActive).toISOString()).toBe(iso);

      const fresh = await User.findById(user._id);
      expect(fresh.lastActive).toBeInstanceOf(Date);
      expect(fresh.lastActive.toISOString()).toBe(iso);
    });

    test("ignores non-string credentialId and non-boolean enabled", async () => {
      const user = await seedUser();

      const res = makeRes();
      await updateAppLockSettings(
        {
          user: { id: user._id.toString() },
          body: { enabled: "yes", credentialId: 42, timeout: 200 },
        },
        res,
      );

      expect(res._status).toBe(200);
      // Only the numeric timeout passes the type guards
      expect(res._body.appLockEnabled).toBe(false); // schema default
      expect(res._body.appLockCredentialId).toBe(null); // schema default
      expect(res._body.appLockTimeout).toBe(200);
    });

    test("responds with current defaults after a partial update", async () => {
      const user = await seedUser();

      const res = makeRes();
      await updateAppLockSettings(
        { user: { id: user._id.toString() }, body: { enabled: true } },
        res,
      );

      expect(res._status).toBe(200);
      expect(res._body).toEqual({
        success: true,
        appLockEnabled: true,
        appLockTimeout: 60, // untouched default
        appLockCredentialId: null, // untouched default
        appLockPinEnc: null, // untouched default
        lastActive: null,
      });
    });
  });
});
