import mongoose from 'mongoose';
import { MongoMemoryReplSet } from 'mongodb-memory-server';
import { readFile, readdir, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const directory = path.dirname(fileURLToPath(import.meta.url));
const profileDirectory = path.join(directory, 'profiles');
const dataDirectory = path.join(directory, 'data');
const port = Number(process.env.LOCAL_MONGO_PORT || 27017);
let mongo;

async function stop() {
  await mongoose.disconnect().catch(() => {});
  if (mongo) await mongo.stop().catch((error) => console.error('[local-db setup] Stop failed:', error.message));
  process.exit(0);
}
process.once('SIGINT', stop);
process.once('SIGTERM', stop);

try {
  const files = (await readdir(profileDirectory)).filter((file) => file.endsWith('.ejson'));
  if (!files.length) throw new Error('No profile exports found. Run `npm run db:export-accounts` once first.');

  const seed = new Map();
  for (const file of files) {
    const profile = mongoose.mongo.BSON.EJSON.parse(await readFile(path.join(profileDirectory, file), 'utf8'));
    for (const [name, docs] of Object.entries(profile)) {
      if (!seed.has(name)) seed.set(name, new Map());
      for (const doc of docs) seed.get(name).set(doc._id.toString(), doc);
    }
  }

  await mkdir(dataDirectory, { recursive: true });
  mongo = await MongoMemoryReplSet.create({
    replSet: { count: 1, storageEngine: 'wiredTiger', name: 'fairfare-local-rs' },
    instanceOpts: [{ dbPath: dataDirectory, port, dbName: 'fairfare_dev' }],
  });
  const uri = mongo.getUri('fairfare_dev');
  await mongoose.connect(uri);
  const db = mongoose.connection.db;
  const existingCollections = await db.listCollections().toArray();
  if (existingCollections.length === 0) {
    for (const [name, docMap] of seed) {
      const docs = [...docMap.values()];
      if (docs.length) await db.collection(name).insertMany(docs, { ordered: true });
    }
    console.log(`Imported ${files.length} profile files into ${uri}`);
  } else {
    console.log(`Using existing local data at ${uri}; profile files were not re-imported.`);
  }
  console.log('Local MongoDB is running. Press Ctrl+C to stop it.');
  await new Promise(() => {});
} catch (error) {
  console.error('[local-db setup] Failed:', error.message);
  await mongoose.disconnect().catch(() => {});
  if (mongo) await mongo.stop().catch(() => {});
  process.exitCode = 1;
}
