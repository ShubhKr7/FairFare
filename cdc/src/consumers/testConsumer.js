import { createKafka } from "../config/kafka.js";
import { EVENT_TOPIC } from "../topics/constants.js";

const kafka = createKafka();
const consumer = kafka.consumer({
  groupId: process.env.KAFKA_CONSUMER_GROUP || "fairfare-cdc-test-consumer",
});

async function start() {
  await consumer.connect();
  await consumer.subscribe({ topic: EVENT_TOPIC, fromBeginning: true });

  await consumer.run({
    eachMessage: async ({ message }) => {
      if (!message.value) return;
      console.log(JSON.stringify(JSON.parse(message.value.toString()), null, 2));
    },
  });
}

async function shutdown(signal) {
  console.log(`${signal} received; stopping test consumer`);
  await consumer.disconnect();
}

process.once("SIGTERM", () => shutdown("SIGTERM"));
process.once("SIGINT", () => shutdown("SIGINT"));

start().catch(async (error) => {
  console.error("Test consumer failed:", error);
  await consumer.disconnect();
  process.exitCode = 1;
});
