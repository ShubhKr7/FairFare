export class EventProducer {
  constructor(kafka) {
    this.producer = kafka.producer();
  }

  async connect() {
    await this.producer.connect();
  }

  async publish(event) {
    await this.producer.send({
      topic: `fairfare.${event.collection}`,
      messages: [{
        key: event.documentId || event.eventId,
        value: JSON.stringify(event),
      }],
    });
  }

  async disconnect() {
    await this.producer.disconnect();
  }
}
