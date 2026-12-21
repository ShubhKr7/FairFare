// =============================================================================
// tests/integration/controllers/promo.controller.test.js
// -----------------------------------------------------------------------------
// TIER:   INTEGRATION
// TARGET: controllers/promo.js (sendPromotionalNotification)
// =============================================================================

import { jest, expect, describe, test, beforeEach, afterEach, beforeAll, afterAll } from "@jest/globals";
import { connectTestDb, clearDb, disconnectTestDb } from "../../../helpers/db.js";
import { User } from "../../../models/schema.js";

const mockSendMultipleNotifications = jest.fn().mockResolvedValue(undefined);

await jest.unstable_mockModule("../../../controllers/Notifications.js", () => ({
  sendMultipleNotifications: mockSendMultipleNotifications,
}));

const { sendPromotionalNotification } = await import("../../../controllers/promo.js");

describe("Promo Controller — Integration", () => {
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

  function makeRes() {
    return {
      _status: null,
      _body: null,
      status(code) {
        this._status = code;
        return this;
      },
      json(body) {
        this._body = body;
        return this;
      },
    };
  }

  describe("sendPromotionalNotification", () => {
    test("returns 404 when no users have FCM tokens", async () => {
      await User.create({ username: "no-token", email: "no-token@test.com", password: "Password123!" });

      const res = makeRes();
      await sendPromotionalNotification({ body: { title: "Promo", body: "Special offer!" } }, res);

      expect(res._status).toBe(404);
      expect(res._body.success).toBe(false);
      expect(res._body.message).toMatch(/No users with FCM tokens found/i);
    });

    test("returns 404 when all users have null FCM tokens", async () => {
      await User.create({ username: "null-token", email: "null@test.com", password: "Password123!", fcmToken: null });

      const res = makeRes();
      await sendPromotionalNotification({ body: { title: "Promo", body: "Special offer!" } }, res);

      expect(res._status).toBe(404);
      expect(res._body.message).toMatch(/No users with FCM tokens found/i);
    });

    test("returns 200 and sends notifications when users have FCM tokens", async () => {
      const alice = await User.create({
        username: "alice",
        email: "alice@test.com",
        password: "Password123!",
        fcmToken: "fcm_token_alice",
      });
      const bob = await User.create({
        username: "bob",
        email: "bob@test.com",
        password: "Password123!",
        fcmToken: "fcm_token_bob",
      });

      const res = makeRes();
      await sendPromotionalNotification(
        { body: { title: "Special Sale!", body: "50% off on all items" } },
        res,
      );

      expect(res._status).toBe(200);
      expect(res._body.success).toBe(true);
      expect(res._body.message).toMatch(/sent successfully/i);
      expect(mockSendMultipleNotifications).toHaveBeenCalledWith(
        ["fcm_token_alice", "fcm_token_bob"],
        "Special Sale!",
        "50% off on all items",
      );
    });

    test("sends notifications to users with multiple FCM tokens", async () => {
      await User.create({
        username: "multi",
        email: "multi@test.com",
        password: "Password123!",
        fcmToken: "fcm_token_multi",
      });

      const res = makeRes();
      await sendPromotionalNotification(
        { body: { title: "New Feature", body: "Check out our new chat!" } },
        res,
      );

      expect(res._status).toBe(200);
      expect(res._body.success).toBe(true);
      expect(mockSendMultipleNotifications).toHaveBeenCalledTimes(1);
      expect(mockSendMultipleNotifications).toHaveBeenCalledWith(
        ["fcm_token_multi"],
        "New Feature",
        "Check out our new chat!",
      );
    });

    test("handles error from sendMultipleNotifications gracefully", async () => {
      await User.create({
        username: "error-user",
        email: "error@test.com",
        password: "Password123!",
        fcmToken: "fcm_token_error",
      });

      mockSendMultipleNotifications.mockRejectedValueOnce(new Error("FCM send error"));

      const res = makeRes();
      await sendPromotionalNotification(
        { body: { title: "Test", body: "Test body" } },
        res,
      );

      expect(res._status).toBe(500);
      expect(res._body.success).toBe(false);
      expect(res._body.message).toMatch(/Failed to send promotional notifications/i);
    });

    test("filters out users with empty string FCM tokens", async () => {
      await User.create({
        username: "empty-token",
        email: "empty@test.com",
        password: "Password123!",
        fcmToken: "",
      });
      await User.create({
        username: "valid-token",
        email: "valid@test.com",
        password: "Password123!",
        fcmToken: "valid_fcm_token",
      });

      const res = makeRes();
      await sendPromotionalNotification(
        { body: { title: "Promo Test", body: "Body text" } },
        res,
      );

      expect(res._status).toBe(200);
      // Only the valid token should be included
      expect(mockSendMultipleNotifications).toHaveBeenCalledWith(
        ["valid_fcm_token"],
        "Promo Test",
        "Body text",
      );
    });

    test("includes only non-null FCM tokens in notification list", async () => {
      await User.create({
        username: "alice",
        email: "alice@test.com",
        password: "Password123!",
        fcmToken: "token1",
      });
      await User.create({
        username: "bob",
        email: "bob@test.com",
        password: "Password123!",
        fcmToken: null,
      });
      await User.create({
        username: "charlie",
        email: "charlie@test.com",
        password: "Password123!",
        fcmToken: "token2",
      });

      const res = makeRes();
      await sendPromotionalNotification(
        { body: { title: "Group Promo", body: "Multiple users test" } },
        res,
      );

      expect(res._status).toBe(200);
      expect(mockSendMultipleNotifications).toHaveBeenCalledWith(
        ["token1", "token2"],
        "Group Promo",
        "Multiple users test",
      );
    });
  });
});