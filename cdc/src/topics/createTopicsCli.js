import { createKafka } from "../config/kafka.js";
import { createFairFareTopics } from "./createTopics.js";

const kafka = createKafka();

try {
  await createFairFareTopics(kafka);
  console.log("FairFare Kafka topics are ready");
} catch (error) {
  console.error("Failed to create FairFare Kafka topics:", error);
  process.exitCode = 1;
}
