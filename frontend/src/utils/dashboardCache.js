const DB_NAME = "FairFareOffline";
const DASHBOARD_STORE = "dashboard";
const TRIPS_STORE = "trips";
const MAX_CACHED_EXPENSES = 200;
const DB_VERSION = 3;
const EXPENSES_STORE_NAME = "expenses";
const FRIEND_EXPENSES_STORE_NAME = "friendExpenses";
let databasePromise;

const openDashboardDb = () => {
  if (databasePromise) return databasePromise;

  databasePromise = new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB is not supported"));
      return;
    }

    // Set a timeout to prevent hanging forever if upgrade is blocked
    const timeout = setTimeout(() => {
      databasePromise = null;
      reject(new Error("IndexedDB open timed out (possibly blocked by other tabs)"));
    }, 5000);

    console.log(`[IDB] Opening database ${DB_NAME} v${DB_VERSION}`);
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (e) => {
      const oldVersion = e.oldVersion;
      const newVersion = e.newVersion || DB_VERSION;
      console.log(`[IDB] Upgrading database from ${oldVersion} to ${newVersion}`);
      const db = request.result;
      if (!db.objectStoreNames.contains(DASHBOARD_STORE)) {
        console.log(`[IDB] Creating store: ${DASHBOARD_STORE}`);
        db.createObjectStore(DASHBOARD_STORE);
      }
      if (!db.objectStoreNames.contains(TRIPS_STORE)) {
        console.log(`[IDB] Creating store: ${TRIPS_STORE}`);
        db.createObjectStore(TRIPS_STORE);
      }
      if (!db.objectStoreNames.contains(EXPENSES_STORE_NAME)) {
        db.createObjectStore(EXPENSES_STORE_NAME);
      }
      if (!db.objectStoreNames.contains(FRIEND_EXPENSES_STORE_NAME)) {
        db.createObjectStore(FRIEND_EXPENSES_STORE_NAME);
      }
    };

    request.onsuccess = () => {
      clearTimeout(timeout);
      const db = request.result;
      // Let another tab complete a future schema upgrade instead of keeping
      // this connection open and blocking its versionchange transaction.
      db.onversionchange = () => {
        db.close();
        databasePromise = null;
      };
      console.log(`[IDB] Database opened successfully (v${db.version})`);

      // Safety check: if version is correct but stores are missing (can happen if upgrade was interrupted)
      if (!db.objectStoreNames.contains(TRIPS_STORE)) {
        console.warn(`[IDB] Store ${TRIPS_STORE} missing despite version ${db.version}. This may require a database reset.`);
      }

      resolve(db);
    };
    request.onerror = () => {
      clearTimeout(timeout);
      console.error("[IDB] Database open error:", request.error);
      databasePromise = null;
      reject(request.error);
    };
    request.onblocked = () => {
      // A blocked upgrade may still finish after older app tabs close. Keep the
      // request alive and let onsuccess resolve it; the timeout handles tabs
      // that remain open indefinitely.
      console.warn("[IDB] Database upgrade is waiting for other tabs to close.");
    };
  });

  return databasePromise;
};

const runRead = (storeName, key) =>
  openDashboardDb().then(
    (db) =>
      new Promise((resolve, reject) => {
        const transaction = db.transaction(storeName, "readonly");
        const request = transaction.objectStore(storeName).get(String(key));

        request.onsuccess = () => {
          console.log(`[IDB] Read ${storeName}:${key} success`, request.result ? "found" : "not found");
          resolve(request.result || null);
        };
        request.onerror = () => {
          console.error(`[IDB] Read ${storeName}:${key} error:`, request.error);
          reject(request.error);
        };
        transaction.onabort = () => reject(transaction.error);
      })
  );

const runWrite = (storeName, values) =>
  openDashboardDb().then(
    (db) =>
      new Promise((resolve, reject) => {
        const transaction = db.transaction(storeName, "readwrite");
        const store = transaction.objectStore(storeName);

        values.forEach(({ key, value }) => {
          console.log(`[IDB] Writing ${storeName}:${key}`);
          store.put(value, String(key));
        });

        transaction.oncomplete = () => {
          console.log(`[IDB] Write ${storeName} transaction complete`);
          resolve();
        };
        transaction.onerror = () => {
          console.error(`[IDB] Write ${storeName} transaction error:`, transaction.error);
          reject(transaction.error);
        };
        transaction.onabort = () => reject(transaction.error);
      })
  );

export const getDashboardSnapshot = async (userId) => {
  if (!userId) return null;

  try {
    const direct = await runRead(DASHBOARD_STORE, userId);
    if (direct?.user) return direct.user;
    return null;
  } catch (error) {
    console.error("Failed to read dashboard cache:", error);
    return null;
  }
};

export const saveDashboardSnapshot = async (userId, user) => {
  if (!userId || !user || typeof user !== "object") return false;

  try {
    const snapshot = {
      user,
      cachedAt: Date.now(),
      userId: String(userId),
      serverUserId: user._id ? String(user._id) : null,
    };

    const values = [{ key: String(userId), value: snapshot }];
    if (user._id && String(user._id) !== String(userId)) {
      values.push({ key: String(user._id), value: snapshot });
    }

    await runWrite(DASHBOARD_STORE, values);
    return true;
  } catch (error) {
    console.error("Failed to save dashboard cache:", error);
    return false;
  }
};

export const updateDashboardSnapshot = async (userId, patch) => {
  if (!userId || !patch || typeof patch !== "object") return false;
  const cachedUser = await getDashboardSnapshot(userId);
  if (!cachedUser) return false;
  return saveDashboardSnapshot(userId, { ...cachedUser, ...patch });
};

export const clearDashboardSnapshot = async (userId) => {
  if (!userId) return false;

  try {
    const direct = await runRead(DASHBOARD_STORE, userId);
    const db = await openDashboardDb();
    await new Promise((resolve, reject) => {
      const transaction = db.transaction(DASHBOARD_STORE, "readwrite");
      const store = transaction.objectStore(DASHBOARD_STORE);
      store.delete(String(userId));
      if (direct?.serverUserId) {
        store.delete(direct.serverUserId);
      }

      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });
    return true;
  } catch (error) {
    console.error("Failed to clear dashboard cache:", error);
    return false;
  }
};

// --- Trip snapshots (read-only offline trip details) ---

const dedupeExpenses = (expenses) => {
  const byId = new Map();
  for (const expense of expenses) {
    if (expense?._id) byId.set(String(expense._id), expense);
  }
  return [...byId.values()]
    .sort((a, b) => new Date(b.createdAt || b.date || 0) - new Date(a.createdAt || a.date || 0))
    .slice(0, MAX_CACHED_EXPENSES);
};

export const getTripSnapshot = async (tripId) => {
  if (!tripId) return null;

  try {
    const cached = await runRead(TRIPS_STORE, tripId);
    if (!cached) {
      console.log(`[IDB] No snapshot found for trip:${tripId}`);
      return null;
    }
    // We expect a group object to consider the snapshot "valid"
    if (cached.group && typeof cached.group === "object") {
      return cached;
    }
    console.warn(`[IDB] Invalid snapshot found for trip:${tripId} (no group object)`);
    return null;
  } catch (error) {
    console.error("Failed to read trip cache:", error);
    return null;
  }
};

export const saveTripSnapshot = async (tripId, snapshot) => {
  if (!tripId || !snapshot || typeof snapshot !== "object") return false;

  try {
    const value = {
      group: snapshot.group,
      members: Array.isArray(snapshot.members) ? snapshot.members : [],
      expenses: dedupeExpenses(Array.isArray(snapshot.expenses) ? snapshot.expenses : []),
      cachedAt: Date.now(),
      tripId: String(tripId),
    };
    await runWrite(TRIPS_STORE, [{ key: String(tripId), value }]);
    console.log(`[IDB] Saved snapshot for trip:${tripId}`);
    return true;
  } catch (error) {
    console.error("Failed to save trip cache:", error);
    return false;
  }
};

export const updateTripSnapshot = async (tripId, patch) => {
  if (!tripId || !patch || typeof patch !== "object") return false;
  try {
    const db = await openDashboardDb();
    return await new Promise((resolve, reject) => {
      // Read and write in one readwrite transaction. Separate transactions here
      // allowed dashboard meta and expense prefetches to overwrite each other.
      const transaction = db.transaction(TRIPS_STORE, "readwrite");
      const store = transaction.objectStore(TRIPS_STORE);
      const key = String(tripId);
      const request = store.get(key);

      request.onsuccess = () => {
        const cached = request.result || {};
        const merged = {
          group: patch.group && typeof patch.group === "object"
            ? { ...(cached.group || {}), ...patch.group }
            : (patch.group || cached.group),
          members: patch.members ?? cached.members ?? [],
          expenses: patch.expenses
            ? dedupeExpenses([...(cached.expenses || []), ...patch.expenses])
            : cached.expenses || [],
          cachedAt: Date.now(),
          tripId: key,
        };
        store.put(merged, key);
      };
      request.onerror = () => reject(request.error);
      transaction.oncomplete = () => resolve(true);
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });
  } catch (error) {
    console.error("Failed to update trip cache:", error);
    return false;
  }
};

export const clearTripSnapshot = async (tripId) => {
  if (!tripId) return false;

  try {
    const db = await openDashboardDb();
    await new Promise((resolve, reject) => {
      const transaction = db.transaction(TRIPS_STORE, "readwrite");
      transaction.objectStore(TRIPS_STORE).delete(String(tripId));

      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });
    return true;
  } catch (error) {
    console.error("Failed to clear trip cache:", error);
    return false;
  }
};

/**
 * Personal-expense cache (offline read-only mode).
 *
 * Stores the first page of personal transactions per user so the
 * PersonalExpense page can render its latest data while offline.
 * `hasMore`/`nextCursor` are intentionally not cached: loading older pages
 * is a network fetch and is blocked in offline mode.
 */

export const getPersonalExpensesCache = async (userId) => {
  if (!userId) return null;

  try {
    const record = await runRead(EXPENSES_STORE_NAME, userId);
    if (record?.transactions) return record;
    return null;
  } catch (error) {
    console.error("Failed to read personal expenses cache:", error);
    return null;
  }
};

export const savePersonalExpensesCache = async (userId, data) => {
  if (!userId || !data || typeof data !== "object") return false;

  try {
    const record = {
      transactions: data.transactions || [],
      totalSpending: data.totalSpending || 0,
      totalCount: data.totalCount || 0,
      cachedAt: Date.now(),
      userId: String(userId),
      serverUserId: data.serverUserId ? String(data.serverUserId) : null,
    };

    const values = [{ key: String(userId), value: record }];
    if (record.serverUserId && record.serverUserId !== String(userId)) {
      values.push({ key: record.serverUserId, value: record });
    }

    await runWrite(EXPENSES_STORE_NAME, values);
    return true;
  } catch (error) {
    console.error("Failed to save personal expenses cache:", error);
    return false;
  }
};

export const updatePersonalExpensesCache = async (userId, update) => {
  if (!userId || typeof update !== "function") return false;

  const cached = await getPersonalExpensesCache(userId);
  if (!cached) return false;

  try {
    const next = update(cached);
    if (!next || typeof next !== "object") return false;
    return await savePersonalExpensesCache(userId, next);
  } catch (error) {
    console.error("Failed to update personal expenses cache:", error);
    return false;
  }
};

export const clearPersonalExpensesCache = async (userId) => {
  if (!userId) return false;

  try {
    const direct = await runRead(EXPENSES_STORE_NAME, userId);
    const db = await openDashboardDb();
    await new Promise((resolve, reject) => {
      const transaction = db.transaction(EXPENSES_STORE_NAME, "readwrite");
      const store = transaction.objectStore(EXPENSES_STORE_NAME);
      store.delete(String(userId));
      if (direct?.serverUserId) {
        store.delete(direct.serverUserId);
      }

      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });
    return true;
  } catch (error) {
    console.error("Failed to clear personal expenses cache:", error);
    return false;
  }
};

/**
 * Friend (transaction-history) cache, one record per (user, friend) pair.
 *
 * Stores the first page of a friend's transactions so the
 * TransactionHistory page can render its latest data while offline.
 * `hasMore`/`nextCursor` are intentionally not cached: loading older pages
 * is a network fetch and is blocked in offline mode.
 */

const friendKey = (userId, friendId) => `${userId}:${friendId}`;

export const getFriendExpensesCache = async (userId, friendId) => {
  if (!userId || !friendId) return null;

  try {
    const record = await runRead(FRIEND_EXPENSES_STORE_NAME, friendKey(userId, friendId));
    if (record?.transactions) return record;
    return null;
  } catch (error) {
    console.error("Failed to read friend expenses cache:", error);
    return null;
  }
};

export const saveFriendExpensesCache = async (userId, friendId, data) => {
  if (!userId || !friendId || !data || typeof data !== "object") return false;

  try {
    const record = {
      transactions: data.transactions || [],
      friendName: data.friendName || null,
      netBalance: data.netBalance || 0,
      activityInfo: data.activityInfo || null,
      cachedAt: Date.now(),
      userId: String(userId),
      friendId: String(friendId),
    };

    await runWrite(FRIEND_EXPENSES_STORE_NAME, [
      { key: friendKey(userId, friendId), value: record },
    ]);
    return true;
  } catch (error) {
    console.error("Failed to save friend expenses cache:", error);
    return false;
  }
};

export const clearFriendExpensesCache = async (userId) => {
  if (!userId) return false;

  try {
    const db = await openDashboardDb();
    const prefix = `${String(userId)}:`;
    const allKeys = await new Promise((resolve, reject) => {
      const request = db
        .transaction(FRIEND_EXPENSES_STORE_NAME, "readonly")
        .objectStore(FRIEND_EXPENSES_STORE_NAME)
        .getAllKeys();
      request.onsuccess = () => resolve(request.result || []);
      request.onerror = () => reject(request.error);
    });

    const matches = allKeys.filter((key) => String(key).startsWith(prefix));
    if (matches.length) {
      await new Promise((resolve, reject) => {
        const transaction = db.transaction(
          FRIEND_EXPENSES_STORE_NAME,
          "readwrite"
        );
        const store = transaction.objectStore(FRIEND_EXPENSES_STORE_NAME);
        matches.forEach((key) => store.delete(key));
        transaction.oncomplete = () => resolve();
        transaction.onerror = () => reject(transaction.error);
        transaction.onabort = () => reject(transaction.error);
      });
    }
    return true;
  } catch (error) {
    console.error("Failed to clear friend expenses cache:", error);
    return false;
  }
};

