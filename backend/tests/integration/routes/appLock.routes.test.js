// =============================================================================
// tests/integration/routes/appLock.routes.test.js
// -----------------------------------------------------------------------------
// TIER:   INTEGRATION
// TARGET: routes/user.js  (GET /user/app-lock-status, PATCH /user/app-lock)
//
// WHY THIS FILE EXISTS
//   Route-level counterpart for the app lock feature. Drives the real
//   Express routing table through supertest to catch bugs that controller-
//   level tests miss:
//     - wrong HTTP method (GET vs PATCH)
//     - a path typo that silently 404s
//     - auth middleware missing on an app lock route
//     - route order: /app-lock-status must be matched before /:id
//
//   Uses helpers/testApp.js so index.js (DB connect, port binding) is never
//   imported. Models run against the in-memory replica set from helpers/db.js.
//
//   Auth: routes/user.js wires the `auth` middleware, which verifies the
//   Bearer token; the token sub is the identity (a client-supplied `id`
//   header is ignored). signAccessToken + the header, like the rest of the
//   test suite.
// =============================================================================

import { jest, expect, describe, test, beforeAll, afterAll, beforeEach } from "@jest/globals";

// Mock external services at the module boundary so no real SDK is touched.
await jest.unstable_mockModule("../../../utils/mailService.js", () => ({
  sendMail: jest.fn(),
}));
await jest.unstable_mockModule("../../../service/notificationService.js", () => ({
  default: { sendService: jest.fn(), sendToMultiple: jest.fn() },
}));
await jest.unstable_mockModule("../../../firebaseAdmin.js", () => ({
  default: { messaging: () => ({ send: jest.fn() }) },
}));

const supertest = await import("supertest");
const { createTestApp } = await import("../../../helpers/testApp.js");
const { connectTestDb, clearDb, disconnectTestDb } = await import("../../../helpers/db.js");
const { signAccessToken } = await import("../../../utils/jwt.js");
const { User } = await import("../../../models/schema.js");

const request = supertest.default(createTestApp());

describe("app lock routes — integration (routes/user.js)", () => {
  let user;

  beforeAll(async () => {
    await connectTestDb();
  });

  beforeEach(async () => {
    await clearDb();
    user = await User.create({
      username: "applockroute",
      email: "routeapplock@itest.com",
      password: "Password123!",
    });
  });

  afterAll(async () => {
    await disconnectTestDb();
  });

  function authHeaders() {
    const token = signAccessToken(user._id.toString());
    return {
      Authorization: `Bearer ${token}`,
      id: user._id.toString(),
    };
  }

  // ─── GET /user/app-lock-status ────────────────────────────────────────────

  describe("GET /user/app-lock-status", () => {
    test("returns 401 without a Bearer token", async () => {
      const res = await request.get("/user/app-lock-status");
      expect(res.status).toBe(401);
    });

    test("a mismatched id header is ignored — the token sub is the identity", async () => {
      const other = await User.create({
        username: "someoneelse",
        email: "other@itest.com",
        password: "Password123!",
      });
      const res = await request
        .get("/user/app-lock-status")
        .set("Authorization", `Bearer ${signAccessToken(user._id.toString())}`)
        .set("id", other._id.toString());
      // the id header no longer participates in auth — the token decides
      expect(res.status).toBe(200);
    });

    test("returns schema defaults for a fresh user", async () => {
      const res = await request
        .get("/user/app-lock-status")
        .set(authHeaders());

      expect(res.status).toBe(200);
      expect(res.body.appLockEnabled).toBe(false);
      expect(res.body.appLockTimeout).toBe(60);
      expect(res.body.appLockCredentialId).toBeNull();
      // The auth middleware stamps lastActive fire-and-forget
      // (middleware/auth.js), so it may or may not have landed before this
      // controller's findById resolves — accept null or a valid Date.
      if (res.body.lastActive != null) {
        expect(new Date(res.body.lastActive).toString()).not.toBe("Invalid Date");
      }
    });

    test("returns the stored state after a PATCH", async () => {
      await request
        .patch("/user/app-lock")
        .set(authHeaders())
        .send({ enabled: true, credentialId: "AQID", timeout: 90 });

      const res = await request
        .get("/user/app-lock-status")
        .set(authHeaders());

      expect(res.status).toBe(200);
      expect(res.body.appLockEnabled).toBe(true);
      expect(res.body.appLockCredentialId).toBe("AQID");
      expect(res.body.appLockTimeout).toBe(90);
    });

    test("route order: /app-lock-status is NOT swallowed by /:id", async () => {
      // If /:id were matched first, this would 404 or return user details.
      // Asserting the app-lock payload shape proves the specific route wins.
      const res = await request.get("/user/app-lock-status").set(authHeaders());
      expect(res.status).toBe(200);
      expect(res.body.appLockEnabled).toBeDefined();
      expect(res.body.user).toBeUndefined();
    });
  });

  // ─── PATCH /user/app-lock ─────────────────────────────────────────────────

  describe("PATCH /user/app-lock", () => {
    test("returns 401 without authentication", async () => {
      const res = await request.patch("/user/app-lock").send({ enabled: true });
      expect(res.status).toBe(401);
    });

    test("updates enabled + credentialId + timeout and echoes the state", async () => {
      const res = await request
        .patch("/user/app-lock")
        .set(authHeaders())
        .send({ enabled: true, credentialId: "AQAB", timeout: 120 });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.appLockEnabled).toBe(true);
      expect(res.body.appLockCredentialId).toBe("AQAB");
      expect(res.body.appLockTimeout).toBe(120);
    });

    test("persists the update to the user document", async () => {
      await request
        .patch("/user/app-lock")
        .set(authHeaders())
        .send({ enabled: true, timeout: 300 });

      const fresh = await User.findById(user._id);
      expect(fresh.appLockEnabled).toBe(true);
      expect(fresh.appLockTimeout).toBe(300);
    });

    test("returns 400 when no updatable fields are sent", async () => {
      const res = await request
        .patch("/user/app-lock")
        .set(authHeaders())
        .send({});

      expect(res.status).toBe(400);
      expect(res.body.message).toMatch(/no fields to update/i);
    });

    test("drops a timeout below the 10s minimum instead of applying it", async () => {
      const res = await request
        .patch("/user/app-lock")
        .set(authHeaders())
        .send({ enabled: true, timeout: 5 });

      expect(res.status).toBe(200);
      expect(res.body.appLockEnabled).toBe(true);
      expect(res.body.appLockTimeout).toBe(60); // default kept

      const fresh = await User.findById(user._id);
      expect(fresh.appLockTimeout).toBe(60);
    });

    test("PATCH is a partial update: untouched fields keep their values", async () => {
      await request
        .patch("/user/app-lock")
        .set(authHeaders())
        .send({ enabled: true, credentialId: "AQAB", timeout: 90 });

      const res = await request
        .patch("/user/app-lock")
        .set(authHeaders())
        .send({ timeout: 45 });

      expect(res.status).toBe(200);
      expect(res.body.appLockEnabled).toBe(true); // still enabled
      expect(res.body.appLockCredentialId).toBe("AQAB"); // still there
      expect(res.body.appLockTimeout).toBe(45); // updated
    });
  });
});
