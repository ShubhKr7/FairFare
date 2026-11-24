import { Kafka } from "kafkajs";

export function createKafka() {
  const brokers = (process.env.KAFKA_BROKER || "localhost:9092")
    .split(",")
    .map((broker) => broker.trim())
    .filter(Boolean);

  return new Kafka({
    clientId: process.env.KAFKA_CLIENT_ID || "fairfare-cdc",
    brokers,
  });
}
