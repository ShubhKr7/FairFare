import test from "node:test";
import assert from "node:assert/strict";
import { EventProducer } from "../src/producers/eventProducer.js";
import { CDC_TOPICS, EVENT_TOPIC, DLQ_TOPIC } from "../src/topics/constants.js";
import { createFairFareTopics } from "../src/topics/createTopics.js";

test("publishes every CDC event to the shared topic keyed by document ID", async () => {
  let sent;
  const producer = new EventProducer({
    producer: () => ({
      connect: async () => {},
      send: async (message) => { sent = message; },
      disconnect: async () => {},
    }),
  });

  const event = { eventId: "evt-1", collection: "expenses", documentId: "expense-1" };
  await producer.publish(event);

  assert.equal(sent.topic, EVENT_TOPIC);
  assert.equal(sent.messages[0].key, "expense-1");
  assert.equal(sent.messages[0].value, JSON.stringify(event));
});

test("creates the event and reserved DLQ topics", async () => {
  let created;
  let disconnected = false;
  const kafka = {
    admin: () => ({
      connect: async () => {},
      createTopics: async (options) => { created = options.topics; },
      disconnect: async () => { disconnected = true; },
    }),
  };

  await createFairFareTopics(kafka);

  assert.deepEqual(created, CDC_TOPICS);
  assert.deepEqual(created.map(({ topic }) => topic), [EVENT_TOPIC, DLQ_TOPIC]);
  assert.equal(disconnected, true);
});
