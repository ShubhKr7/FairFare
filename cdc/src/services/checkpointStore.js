export class CheckpointStore {
  constructor(database) {
    this.collection = database.collection("cdc_checkpoints");
  }

  async get(collectionName) {
    const checkpoint = await this.collection.findOne({ _id: `fairfare.${collectionName}` });
    return checkpoint?.resumeToken || null;
  }

  async save(collectionName, resumeToken) {
    await this.collection.updateOne(
      { _id: `fairfare.${collectionName}` },
      { $set: { resumeToken, updatedAt: new Date() } },
      { upsert: true }
    );
  }
}
