// =============================================================================
// helpers/db.js
// -----------------------------------------------------------------------------
// WHY THIS FILE EXISTS
//   Integration and e2e tests need a REAL MongoDB (so queries, indexes,
//   populate, and transactions behave exactly like production) but they must
//   NOT touch the developer's or CI's production database.
//
//   mongodb-memory-server spins up a real MongoDB binary in a temp directory,
//   bound to a random port, isolated from everything else. It is deleted when
//   the server stops. This gives us production-faithful behavior with zero
//   side effects.
//
//   We use MongoMemoryReplSet (not standalone MongoMemoryServer) because
//   Mongoose transactions require replica set mode to work.
//
// USAGE
//   import { connectTestDb, disconnectTestDb, clearDb } from "../../helpers/db.js";
//
//   beforeAll(async () => { await connectTestDb(); });
//   afterEach(async () => { await clearDb(); });
//   afterAll(async () => { await disconnectTestDb(); });
// =============================================================================

import { MongoMemoryReplSet } from "mongodb-memory-server";
import mongoose from "mongoose";

let mongo; // holds the in-memory replica set instance for teardown

/**
 * Start an in-memory MongoDB replica set and connect mongoose to it.
 * Also overrides process.env.MONGO_URI so any module that reads it
 * (e.g. db/mongoDb.js) points at the test instance.
 */
export async function connectTestDb() {
  const maxAttempts = 5;
  let lastError;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    let instance;
    try {
      instance = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
      const uri = instance.getUri();

      process.env.MONGO_URI = uri; // redirect db/mongoDb.js to the test instance

      await mongoose.connect(uri);
      mongo = instance;
      return mongoose;
    } catch (err) {
      lastError = err;
      if (instance) {
        await filterEconnResetWarn(() =>
          instance.stop({ doCleanup: true, force: true })
        ).catch(() => {});
      }
      const msg = String(err?.message || "");
      const isPortRace = /already in use|EADDRINUSE/i.test(msg);
      if (!isPortRace || attempt === maxAttempts) {
        throw err;
      }
    }
  }

  throw lastError;
}

/**
 * Drop all data between tests so each test starts from a clean slate.
 * Cheaper than reconnecting; keeps indexes intact.
 */
export async function clearDb() {
  if (!mongoose.connection.db) return;
  const collections = await mongoose.connection.db.collections();
  for (const collection of collections) {
    await collection.deleteMany();
  }
}

/**
 * Disconnect mongoose and stop the in-memory server.
 * Always call this in afterAll to avoid Jest hanging ("Jest did not exit").
 */
export async function disconnectTestDb() {
  await mongoose.disconnect();
  if (mongo) {
    // Stop under the ECONNRESET warn-filter: the shutdown race in MMS is
    // cosmetic (see filterEconnResetWarn), and its stray console.warn is
    // the only noise this teardown should be able to produce.
    await filterEconnResetWarn(() =>
      mongo.stop({ doCleanup: true, force: true })
    );
    mongo = null;
  }
}

/**
 * WHY THIS EXISTS
 *   When MongoMemoryReplSet.stop() shuts the replica set down, it opens a
 *   fresh admin connection and sends `shutdown: 1`. Because mongod tears
 *   that socket down mid-command, Node surfaces a "read ECONNRESET" to the
 *   library's catch handler (known upstream issue: typegoose/mongodb-memory-server#900).
 *   MMS 10.4.3 ships a guard for exactly this, but under Jest's ESM VM
 *   runtime the guard's error-shape check intermittently fails, so a stray
 *   `console.warn(err)` reaches Jest's console capture and prints the
 *   flaky "Error: read ECONNRESET" block seen in test output.
 *
 *   guard lives in node_modules and can't be patched portably, so we
 *   filter at our teardown boundary instead: around mongo.stop() only,
 *   swallow warn calls carrying this exact error signature, and restore
 *   the original console.warn afterward (even if stop rejects).
 *
 *   Scope is deliberately narrow — only errors whose code/message say
 *   ECONNRESET are swallowed; every other warning passes through.
 *   The check must NOT use `instanceof Error`: the error is created in
 *   Jest's VM realm, whose Error prototype differs from ours (same
 *   realm split that defeats MMS's own guard).
 */
export function filterEconnResetWarn(stopFn) {
  const originalWarn = console.warn;
  console.warn = (...args) => {
    const isMmsShutdownReset = args.some(
      (a) =>
        a &&
        ("ECONNRESET" === a.code || /ECONNRESET/.test(String(a.message)))
    );
    if (isMmsShutdownReset) return; // harmless teardown noise — swallow
    originalWarn(...args);
  };
  return Promise.resolve()
    .then(() => stopFn())
    .finally(() => {
      console.warn = originalWarn;
    });
}
