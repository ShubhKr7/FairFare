import { createMongoClient } from "./config/mongodb.js";
import { createKafka } from "./config/kafka.js";
import { CheckpointStore } from "./services/checkpointStore.js";
import { EventProducer } from "./producers/eventProducer.js";
import { normalizeChangeEvent } from "./services/eventNormalizer.js";
import { createFairFareTopics } from "./topics/createTopics.js";

const COLLECTIONS = ["users", "expenses", "groups", "notifications"];

async function start() {
  const mongoClient = createMongoClient();
  await mongoClient.connect();

  const databaseName = process.env.CDC_DATABASE || "fairfare";
  const database = mongoClient.db(databaseName);
  const checkpointStore = new CheckpointStore(database);
  const kafka = createKafka();
  await createFairFareTopics(kafka);
  const producer = new EventProducer(kafka);
  await producer.connect();

  let stopping = false;
  const streams = [];

  for (const collectionName of COLLECTIONS) {
    const resumeToken = await checkpointStore.get(collectionName);
    const options = {
      fullDocument: "updateLookup",
      ...(resumeToken ? { resumeAfter: resumeToken } : {}),
    };

    const stream = database
      .collection(collectionName)
      .watch([], options);

    streams.push(stream);
    void (async () => {
      try {
        for await (const changeEvent of stream) {
          const event = normalizeChangeEvent(changeEvent);
          if (!event) continue;

          await producer.publish(event);
          await checkpointStore.save(collectionName, changeEvent._id);
        }
      } catch (error) {
        if (!stopping) {
          console.error(`CDC stream failed for ${collectionName}:`, error);
          process.exitCode = 1;
          setTimeout(() => process.exit(1), 100);
        }
      }
    })();
  }

  async function shutdown(signal) {
    if (stopping) return;
    stopping = true;
    console.log(`${signal} received; stopping CDC worker`);
    for (const stream of streams) await stream.close();
    await producer.disconnect();
    await mongoClient.close();
  }

  process.once("SIGTERM", () => shutdown("SIGTERM"));
  process.once("SIGINT", () => shutdown("SIGINT"));
  console.log(`CDC worker watching ${COLLECTIONS.join(", ")}`);
}

start().catch((error) => {
  console.error("CDC worker failed to start:", error);
  process.exit(1);
});
