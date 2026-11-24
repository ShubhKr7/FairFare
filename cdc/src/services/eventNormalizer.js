import { randomUUID } from "node:crypto";
import { sanitizeDocument } from "./sanitizer.js";

const OPERATION_NAMES = {
  insert: "INSERT",
  update: "UPDATE",
  replace: "UPDATE",
  delete: "DELETE",
};

export function normalizeChangeEvent(changeEvent) {
  const operation = OPERATION_NAMES[changeEvent.operationType];
  if (!operation) return null;

  const documentId =
    changeEvent.documentKey?._id?.toString() ||
    changeEvent.fullDocument?._id?.toString() ||
    null;

  const updatedFields = changeEvent.updateDescription?.updatedFields
    ? Object.keys(changeEvent.updateDescription.updatedFields)
    : [];
  const clusterTime = changeEvent.clusterTime;
  let eventTimestamp = new Date();
  if (clusterTime instanceof Date) {
    eventTimestamp = clusterTime;
  } else if (typeof clusterTime?.toDate === "function") {
    eventTimestamp = clusterTime.toDate();
  } else if (typeof clusterTime?.getHighBits === "function") {
    eventTimestamp = new Date(clusterTime.getHighBits() * 1000);
  }

  return {
    eventId: `evt_${randomUUID()}`,
    database: changeEvent.ns?.db || process.env.CDC_DATABASE || "fairfare",
    collection: changeEvent.ns?.coll,
    operation,
    documentId,
    timestamp: eventTimestamp.toISOString(),
    updatedFields,
    data: operation === "DELETE"
      ? null
      : sanitizeDocument(changeEvent.ns?.coll, changeEvent.fullDocument),
  };
}
