export const EVENT_TOPIC = "fairfare.cdc.events";
export const DLQ_TOPIC = "fairfare.cdc.dlq";

export const CDC_TOPICS = [
  { topic: EVENT_TOPIC, numPartitions: 3, replicationFactor: 1 },
  { topic: DLQ_TOPIC, numPartitions: 1, replicationFactor: 1 },
];
