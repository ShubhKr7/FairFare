// =============================================================================
// tests/integration/controllers/notifications.controller.test.js
// -----------------------------------------------------------------------------
// TIER:   INTEGRATION
// TARGET: controllers/Notifications.js & controllers/activity.js
//
// WHY THIS FILE EXISTS
//   Tests all functions in Notifications.js and activity.js to achieve >95% code coverage:
//   - Notifications.js: sendOneNotification, sendMultipleNotifications
//   - activity.js: createNotification, getNotifications, getUnreadCount,
//     markAsRead, markAllAsRead, deleteAllNotifications
// =============================================================================

import { jest, expect, describe, test, beforeEach, afterEach, beforeAll, afterAll } from "@jest/globals";
import { connectTestDb, clearDb, disconnectTestDb } from "../../../helpers/db.js";
import { User, Notification } from "../../../models/schema.js";
import mongoose from "mongoose";

// Mocks for notification service
const mockSendService = jest.fn().mockResolvedValue({ success: true });
const mockSendToMultiple = jest.fn().mockResolvedValue({ successCount: 2, failureCount: 0, responses: [{ success: true }, { success: true }] });

await jest.unstable_mockModule("../../../service/notificationService.js", () => ({
  default: {
    sendService: (...args) => mockSendService(...args),
    sendToMultiple: (...args) => mockSendToMultiple(...args),
  },
}));

const { sendOneNotification, sendMultipleNotifications } = await import("../../../controllers/Notifications.js");
const {
  createNotification,
  getNotifications,
  getUnreadCount,
  markAsRead,
  markAllAsRead,
  deleteAllNotifications,
} = await import("../../../controllers/activity.js");

describe("Notifications & Activity Controllers — Integration", () => {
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

  describe("Notifications.js", () => {
    test("sendOneNotification returns early if token, title, or body missing", async () => {
      await expect(sendOneNotification("", "Title", "Body")).resolves.toBeUndefined();
      await expect(sendOneNotification("token123", "", "Body")).resolves.toBeUndefined();
      await expect(sendOneNotification("token123", "Title", "")).resolves.toBeUndefined();
      expect(mockSendService).not.toHaveBeenCalled();
    });

    test("sendOneNotification calls notificationService.sendService successfully", async () => {
      await sendOneNotification("token123", "Hello", "World");
      expect(mockSendService).toHaveBeenCalledWith("token123", "Hello", "World");
    });

    test("sendOneNotification handles service error gracefully", async () => {
      mockSendService.mockRejectedValueOnce(new Error("Firebase down"));
      await expect(sendOneNotification("token123", "Hello", "World")).resolves.toBeUndefined();
    });

    test("sendMultipleNotifications returns early if invalid tokens array, title, or body missing", async () => {
      await expect(sendMultipleNotifications("not-an-array", "Title", "Body")).resolves.toBeUndefined();
      await expect(sendMultipleNotifications([], "Title", "Body")).resolves.toBeUndefined();
      await expect(sendMultipleNotifications(["token1"], "", "Body")).resolves.toBeUndefined();
      await expect(sendMultipleNotifications(["token1"], "Title", "")).resolves.toBeUndefined();
      expect(mockSendToMultiple).not.toHaveBeenCalled();
    });

    test("sendMultipleNotifications calls notificationService.sendToMultiple successfully", async () => {
      await sendMultipleNotifications(["token1", "token2"], "Hello", "World");
      expect(mockSendToMultiple).toHaveBeenCalledWith(["token1", "token2"], "Hello", "World");
    });

    test("sendMultipleNotifications handles service error gracefully", async () => {
      mockSendToMultiple.mockRejectedValueOnce(new Error("Firebase down"));
      await expect(sendMultipleNotifications(["token1"], "Hello", "World")).resolves.toBeUndefined();
    });
  });

  describe("activity.js", () => {
    let user1, user2;

    beforeEach(async () => {
      user1 = await User.create({
        username: "userone",
        email: "userone@test.com",
        password: "Password123!",
      });
      user2 = await User.create({
        username: "usertwo",
        email: "usertwo@test.com",
        password: "Password123!",
      });
    });

    describe("createNotification", () => {
      test("creates and saves a notification successfully", async () => {
        const notif = await createNotification(
          user1._id,
          user2._id,
          "friend_added",
          "Sent you a friend request",
          user2._id
        );
        expect(notif).toBeDefined();
        expect(notif.recipient.toString()).toBe(user1._id.toString());
        expect(notif.sender.toString()).toBe(user2._id.toString());
        expect(notif.type).toBe("friend_added");
        expect(notif.message).toBe("Sent you a friend request");
        expect(notif.isRead).toBe(false);
      });

      test("throws error if save fails", async () => {
        // Pass invalid ObjectId or schema violation to trigger catch
        await expect(createNotification(null, user2._id, "TYPE", "msg")).rejects.toThrow();
      });
    });

    describe("getNotifications", () => {
      test("fetches recent notifications and cleans up old ones (> 7 days)", async () => {
        // Create a recent notification
        await Notification.create({
          recipient: user1._id,
          sender: user2._id,
          type: "friend_request",
          message: "Recent notification",
          createdAt: new Date(),
        });

        // Create an old notification (> 7 days)
        const eightDaysAgo = new Date(Date.now() - 8 * 24 * 60 * 60 * 1000);
        await Notification.create({
          recipient: user1._id,
          sender: user2._id,
          type: "friend_request",
          message: "Old notification",
          createdAt: eightDaysAgo,
        });

        const res = makeRes();
        await getNotifications(
          { params: { userId: user1._id.toString() }, query: { page: 1, limit: 10 } },
          res
        );

        expect(res._status).toBeNull(); // default 200 via res.json
        expect(res._body.notifications).toHaveLength(1);
        expect(res._body.notifications[0].message).toBe("Recent notification");
        expect(res._body.pagination.total).toBe(1);

        // Verify old notification was deleted
        const oldNotifCount = await Notification.countDocuments({ message: "Old notification" });
        expect(oldNotifCount).toBe(0);
      });

      test("handles errors in getNotifications and returns 500", async () => {
        const res = makeRes();
        // Pass invalid userId that casts error or mock find
        jest.spyOn(Notification, "find").mockImplementationOnce(() => {
          throw new Error("DB error");
        });

        await getNotifications(
          { params: { userId: user1._id.toString() }, query: {} },
          res
        );

        expect(res._status).toBe(500);
        expect(res._body.error).toBe("Failed to fetch notifications");
      });
    });

    describe("getUnreadCount", () => {
      test("returns unread count for notifications in last 7 days", async () => {
        await Notification.create({
          recipient: user1._id,
          sender: user2._id,
          type: "friend_request",
          message: "Unread 1",
          isRead: false,
          createdAt: new Date(),
        });
        await Notification.create({
          recipient: user1._id,
          sender: user2._id,
          type: "friend_request",
          message: "Read 1",
          isRead: true,
          createdAt: new Date(),
        });

        const res = makeRes();
        await getUnreadCount({ params: { userId: user1._id.toString() } }, res);

        expect(res._body.unreadCount).toBe(1);
      });

      test("returns 500 on error in getUnreadCount", async () => {
        const res = makeRes();
        jest.spyOn(Notification, "countDocuments").mockImplementationOnce(() => {
          throw new Error("DB error");
        });

        await getUnreadCount({ params: { userId: user1._id.toString() } }, res);
        expect(res._status).toBe(500);
        expect(res._body.error).toBe("Failed to fetch unread count");
      });
    });

    describe("markAsRead", () => {
      test("marks a single notification as read", async () => {
        const notif = await Notification.create({
          recipient: user1._id,
          sender: user2._id,
          type: "friend_request",
          message: "Unread",
          isRead: false,
        });

        const res = makeRes();
        await markAsRead({ params: { notificationId: notif._id.toString() } }, res);

        expect(res._body.isRead).toBe(true);

        const updated = await Notification.findById(notif._id);
        expect(updated.isRead).toBe(true);
      });

      test("returns 404 when notification not found", async () => {
        const fakeId = new mongoose.Types.ObjectId().toString();
        const res = makeRes();
        await markAsRead({ params: { notificationId: fakeId } }, res);

        expect(res._status).toBe(404);
        expect(res._body.error).toBe("Notification not found");
      });

      test("returns 500 on error in markAsRead", async () => {
        const res = makeRes();
        jest.spyOn(Notification, "findByIdAndUpdate").mockImplementationOnce(() => {
          throw new Error("DB error");
        });

        await markAsRead({ params: { notificationId: new mongoose.Types.ObjectId().toString() } }, res);
        expect(res._status).toBe(500);
        expect(res._body.error).toBe("Failed to mark as read");
      });
    });

    describe("markAllAsRead", () => {
      test("marks all recent unread notifications as read", async () => {
        await Notification.create({
          recipient: user1._id,
          sender: user2._id,
          type: "friend_request",
          message: "Unread 1",
          isRead: false,
          createdAt: new Date(),
        });
        await Notification.create({
          recipient: user1._id,
          sender: user2._id,
          type: "friend_request",
          message: "Unread 2",
          isRead: false,
          createdAt: new Date(),
        });

        const res = makeRes();
        await markAllAsRead({ params: { userId: user1._id.toString() } }, res);

        expect(res._body.message).toBe("All recent notifications marked as read");
        expect(res._body.modifiedCount).toBe(2);

        const unreadRemaining = await Notification.countDocuments({ recipient: user1._id, isRead: false });
        expect(unreadRemaining).toBe(0);
      });

      test("returns 500 on error in markAllAsRead", async () => {
        const res = makeRes();
        jest.spyOn(Notification, "updateMany").mockImplementationOnce(() => {
          throw new Error("DB error");
        });

        await markAllAsRead({ params: { userId: user1._id.toString() } }, res);
        expect(res._status).toBe(500);
        expect(res._body.error).toBe("Failed to mark all as read");
      });
    });

    describe("deleteAllNotifications", () => {
      test("deletes all recent notifications for user", async () => {
        await Notification.create({
          recipient: user1._id,
          sender: user2._id,
          type: "friend_request",
          message: "Notif 1",
          createdAt: new Date(),
        });
        await Notification.create({
          recipient: user1._id,
          sender: user2._id,
          type: "friend_request",
          message: "Notif 2",
          createdAt: new Date(),
        });

        const res = makeRes();
        await deleteAllNotifications({ params: { userId: user1._id.toString() } }, res);

        expect(res._body.message).toBe("All recent notifications deleted");
        expect(res._body.deletedCount).toBe(2);

        const remaining = await Notification.countDocuments({ recipient: user1._id });
        expect(remaining).toBe(0);
      });

      test("returns 500 on error in deleteAllNotifications", async () => {
        const res = makeRes();
        jest.spyOn(Notification, "deleteMany").mockImplementationOnce(() => {
          throw new Error("DB error");
        });

        await deleteAllNotifications({ params: { userId: user1._id.toString() } }, res);
        expect(res._status).toBe(500);
        expect(res._body.error).toBe("Failed to delete notifications");
      });
    });
  });
});
