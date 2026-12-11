import test from "node:test";
import assert from "node:assert/strict";
import { ObjectId, Timestamp } from "mongodb";
import { normalizeChangeEvent } from "../src/services/eventNormalizer.js";

test("normalizes insert and strips restricted user fields", () => {
  const id = new ObjectId();
  const event = normalizeChangeEvent({
    operationType: "insert",
    ns: { db: "fairfare", coll: "users" },
    documentKey: { _id: id },
    clusterTime: Timestamp.fromNumber(Date.now()),
    fullDocument: {
      _id: id,
      username: "Ada",
      email: "ada@example.com",
      password: "secret",
      upiId: "ada@upi",
      fcmToken: "push-token",
    },
  });

  assert.equal(event.operation, "INSERT");
  assert.equal(event.documentId, id.toString());
  assert.equal(event.data.username, "Ada");
  assert.equal("password" in event.data, false);
  assert.equal("upiId" in event.data, false);
  assert.equal("fcmToken" in event.data, false);
});

test("normalizes delete with null data", () => {
  const id = new ObjectId();
  const event = normalizeChangeEvent({
    operationType: "delete",
    ns: { db: "fairfare", coll: "expenses" },
    documentKey: { _id: id },
  });

  assert.equal(event.operation, "DELETE");
  assert.equal(event.documentId, id.toString());
  assert.equal(event.data, null);
});

test("normalizes updates with changed field names", () => {
  const id = new ObjectId();
  const event = normalizeChangeEvent({
    operationType: "update",
    ns: { db: "fairfare", coll: "expenses" },
    documentKey: { _id: id },
    updateDescription: {
      updatedFields: { amount: 125, category: "Food" },
    },
    fullDocument: {
      _id: id,
      title: "Dinner",
      amount: 125,
      category: "Food",
      internalNote: "not allowlisted",
    },
  });

  assert.equal(event.operation, "UPDATE");
  assert.deepEqual(event.updatedFields, ["amount", "category"]);
  assert.equal(event.data.amount, 125);
  assert.equal("internalNote" in event.data, false);
});
