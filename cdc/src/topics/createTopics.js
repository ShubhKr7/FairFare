import { CDC_TOPICS } from "./constants.js";

export async function createFairFareTopics(kafka) {
  const admin = kafka.admin();
  await admin.connect();
  try {
    await admin.createTopics({ topics: CDC_TOPICS });
  } finally {
    await admin.disconnect();
  }
}
