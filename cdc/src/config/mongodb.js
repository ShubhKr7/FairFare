import { MongoClient } from "mongodb";

export function createMongoClient() {
  const uri = process.env.MONGO_URI;
  if (!uri) {
    throw new Error("MONGO_URI is required");
  }
  return new MongoClient(uri);
}
