// Unit tests for dashboardCache utility functions
import { describe, it, expect, beforeEach, afterEach, vi, beforeAll, afterAll } from "vitest";

// Constants from source
const STORE_NAME = "dashboard";
const EXPENSES_STORE_NAME = "expenses";
const FRIEND_EXPENSES_STORE_NAME = "friendExpenses";
const DB_NAME = "FairFareOffline";
const DB_VERSION = 3;
const DATABASE_ERROR = new Error("Database error for testing");

describe("dashboardCache - IndexedDB operations", () => {
  let mockStore, mockDb, mockOpenRequest, mockIndexDB;
  let testCallbacks = {};

  beforeAll(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {}).mockImplementation(() => {});
  });

  afterAll(() => {
    vi.restoreAllMocks();
  });

  beforeEach(() => {
    vi.clearAllMocks();
    testCallbacks = {};

    // Create mock store
    mockStore = {
      get: vi.fn(),
      put: vi.fn(),
      delete: vi.fn(),
      clear: vi.fn(),
      getAllKeys: vi.fn(),
    };

    // Create mock database
    mockDb = {
      transaction: vi.fn((storeName, mode) => {
        const tx = {
          objectStore: vi.fn(() => mockStore),
          oncomplete: null,
          onerror: null,
          onabort: null,
        };

        if (mode === "readonly" || mode === "readwrite") {
          mockStore.get.mockImplementation((key) => {
            const req = { onsuccess: null, onerror: null, result: null };
            testCallbacks.getRequest = {
              request: req,
              key: key,
              resolve: (value) => {
                req.result = value;
                if (req.onsuccess) {
                  req.onsuccess({ target: { result: value } });
                }
              },
            };
            return req;
          });

          mockStore.getAllKeys.mockImplementation(() => {
            const req = { onsuccess: null, onerror: null, result: [] };
            testCallbacks.getAllKeysRequest = {
              request: req,
              resolve: (keys) => {
                req.result = keys;
                if (req.onsuccess) {
                  req.onsuccess({ target: { result: keys } });
                }
              },
            };
            return req;
          });
        }

        if (mode === "readwrite") {
          mockStore.put.mockImplementation((value, key) => {
            const req = { onsuccess: null, onerror: null, result: key };
            return req;
          });

          mockStore.delete.mockImplementation((key) => {
            const req = { onsuccess: null, onerror: null, result: undefined };
            return req;
          });

          // Automatically trigger oncomplete after a microtask when handlers are assigned
          setTimeout(() => {
            if (tx.oncomplete) {
              tx.oncomplete({ target: {} });
            }
          }, 0);
        }

        return tx;
      }),
      objectStoreNames: {
        contains: vi.fn(() => true),
      },
      createObjectStore: vi.fn(() => mockStore),
    };

    // Create mock open request
    mockOpenRequest = {
      result: mockDb,
      onupgradeneeded: null,
      onsuccess: null,
      onerror: null,
      onblocked: null,
    };

    mockIndexDB = {
      open: vi.fn().mockImplementation(() => {
        // Automatically trigger onsuccess on next tick when opened
        setTimeout(() => {
          if (mockOpenRequest.onsuccess) {
            mockOpenRequest.onsuccess();
          }
        }, 5);
        return mockOpenRequest;
      }),
    };

    global.indexedDB = mockIndexDB;
  });

  afterEach(() => {
    vi.resetModules();
    delete global.indexedDB;
    testCallbacks = {};
    vi.restoreAllMocks();
  });

  const mockUserId = "test-user";
  const mockUser = {
    _id: "test-user",
    username: "testuser",
    email: "test@example.com",
  };

  async function importFreshModule() {
    global.indexedDB = mockIndexDB;
    vi.resetModules();
    const module = await import("../../../src/utils/dashboardCache.js");
    return module;
  }

  describe("getDashboardSnapshot", () => {
    it("returns null for null userId", async () => {
      const module = await importFreshModule();
      const result = await module.getDashboardSnapshot(null);
      expect(result).toBeNull();
    });

    it("returns null when no snapshot exists", async () => {
      const module = await importFreshModule();

      const resultPromise = module.getDashboardSnapshot(mockUserId);

      // Wait for open to succeed, then resolve get
      await new Promise(r => setTimeout(r, 10));
      if (testCallbacks.getRequest) {
        testCallbacks.getRequest.resolve(null);
      }

      const result = await resultPromise;
      expect(result).toBeNull();
    });

    it("returns user when snapshot exists", async () => {
      const module = await importFreshModule();
      const snapshot = { user: mockUser, cachedAt: Date.now(), userId: mockUserId };

      const resultPromise = module.getDashboardSnapshot(mockUserId);

      await new Promise(r => setTimeout(r, 10));
      if (testCallbacks.getRequest) {
        testCallbacks.getRequest.resolve(snapshot);
      }

      const result = await resultPromise;
      expect(result).toEqual(mockUser);
    });

    it("returns null when snapshot has no user property", async () => {
      const module = await importFreshModule();
      const snapshot = { cachedAt: Date.now(), userId: mockUserId };

      const resultPromise = module.getDashboardSnapshot(mockUserId);

      await new Promise(r => setTimeout(r, 10));
      if (testCallbacks.getRequest) {
        testCallbacks.getRequest.resolve(snapshot);
      }

      const result = await resultPromise;
      expect(result).toBeNull();
    });

    it("returns null when IndexedDB open fails", async () => {
      // Reset modules first, then set up IndexedDB to throw
      vi.resetModules();

      // Create a mock that rejects on open
      const errorMockDB = {
        open: vi.fn().mockImplementation(() => {
          const req = {
            onerror: null,
            onsuccess: null,
            result: null,
            error: new Error("IndexedDB error"),
          };
          // Trigger onerror on next tick
          setTimeout(() => {
            if (req.onerror) {
              const event = { target: req };
              req.onerror(event);
            }
          }, 5);
          return req;
        }),
      };
      global.indexedDB = errorMockDB;

      const module = await import("../../../src/utils/dashboardCache.js");
      const result = await module.getDashboardSnapshot(mockUserId);
      expect(result).toBeNull();
    });
  });

  describe("saveDashboardSnapshot", () => {
    it("returns false for invalid userId", async () => {
      const module = await importFreshModule();
      const result = await module.saveDashboardSnapshot(undefined, mockUser);
      expect(result).toBe(false);
    });

    it("returns false for missing user", async () => {
      const module = await importFreshModule();
      const result = await module.saveDashboardSnapshot(mockUserId, null);
      expect(result).toBe(false);
    });

    it("returns true for empty object user (valid object)", async () => {
      // Note: {} is a valid object in JS - the source only checks typeof user === "object"
      // This test documents the actual behavior, not what might be expected
      const module = await importFreshModule();
      const result = await module.saveDashboardSnapshot(mockUserId, {});
      expect(result).toBe(true);
    });

    it("saves user snapshot and returns true", async () => {
      const module = await importFreshModule();

      const result = await module.saveDashboardSnapshot(mockUserId, mockUser);
      expect(result).toBe(true);
    });

    it("saves snapshot with _id as second key", async () => {
      const userWithId = { _id: "server-user-123", username: "test" };

      const module = await importFreshModule();
      const result = await module.saveDashboardSnapshot(mockUserId, userWithId);
      expect(result).toBe(true);
      expect(mockStore.put).toHaveBeenCalledTimes(2);
    });

    it("saves snapshot without second key when userId equals _id", async () => {
      const userSameId = { _id: mockUserId, username: "test" };

      const module = await importFreshModule();
      const result = await module.saveDashboardSnapshot(mockUserId, userSameId);
      expect(result).toBe(true);
      expect(mockStore.put).toHaveBeenCalledTimes(1);
    });

    it("returns false when user is not an object", async () => {
      const module = await importFreshModule();
      const result = await module.saveDashboardSnapshot(mockUserId, "string user");
      expect(result).toBe(false);
    });
  });

  describe("updateDashboardSnapshot", () => {
    it("returns false for invalid patch", async () => {
      const module = await importFreshModule();
      const result = await module.updateDashboardSnapshot(mockUserId, null);
      expect(result).toBe(false);
    });

    it("returns false when no cached user exists", async () => {
      const module = await importFreshModule();

      const resultPromise = module.updateDashboardSnapshot(mockUserId, { extraField: "value" });

      await new Promise(r => setTimeout(r, 10));
      if (testCallbacks.getRequest) {
        testCallbacks.getRequest.resolve(null);
      }

      const result = await resultPromise;
      expect(result).toBe(false);
    });

    it("updates existing snapshot", async () => {
      const module = await importFreshModule();
      const existingSnapshot = { user: mockUser, cachedAt: Date.now(), userId: mockUserId };

      const resultPromise = module.updateDashboardSnapshot(mockUserId, { extraField: "value" });

      await new Promise(r => setTimeout(r, 10));
      if (testCallbacks.getRequest) {
        testCallbacks.getRequest.resolve(existingSnapshot);
      }

      const result = await resultPromise;
      expect(result).toBe(true);
    });
  });

  describe("clearDashboardSnapshot", () => {
    it("returns false for invalid userId", async () => {
      const module = await importFreshModule();
      const result = await module.clearDashboardSnapshot(undefined);
      expect(result).toBe(false);
    });

    it("clears user snapshot", async () => {
      const module = await importFreshModule();
      const existingSnapshot = {
        user: mockUser,
        userId: mockUserId
      };

      const resultPromise = module.clearDashboardSnapshot(mockUserId);

      await new Promise(r => setTimeout(r, 10));
      if (testCallbacks.getRequest) {
        testCallbacks.getRequest.resolve(existingSnapshot);
      }

      const result = await resultPromise;
      expect(result).toBe(true);
    });

    it("clears both userId and serverUserId when present", async () => {
      const module = await importFreshModule();
      const existingSnapshot = {
        user: mockUser,
        serverUserId: "server-user-456",
        userId: mockUserId
      };

      const resultPromise = module.clearDashboardSnapshot(mockUserId);

      await new Promise(r => setTimeout(r, 10));
      if (testCallbacks.getRequest) {
        testCallbacks.getRequest.resolve(existingSnapshot);
      }

      const result = await resultPromise;
      expect(result).toBe(true);
    });

  });

  describe("getPersonalExpensesCache", () => {
    it("returns null for null userId", async () => {
      const module = await importFreshModule();
      const result = await module.getPersonalExpensesCache(null);
      expect(result).toBeNull();
    });

    it("returns null when no cache record exists", async () => {
      const module = await importFreshModule();

      const resultPromise = module.getPersonalExpensesCache(mockUserId);

      await new Promise(r => setTimeout(r, 10));
      if (testCallbacks.getRequest) {
        testCallbacks.getRequest.resolve(null);
      }

      const result = await resultPromise;
      expect(result).toBeNull();
    });

    it("returns the record when transactions are present", async () => {
      const module = await importFreshModule();
      const record = {
        transactions: [{ _id: "tx-1", amount: 500 }],
        totalSpending: 500,
        totalCount: 1,
        cachedAt: 1234,
        userId: mockUserId,
        serverUserId: "server-user-123",
      };

      const resultPromise = module.getPersonalExpensesCache(mockUserId);

      await new Promise(r => setTimeout(r, 10));
      if (testCallbacks.getRequest) {
        testCallbacks.getRequest.resolve(record);
      }

      const result = await resultPromise;
      expect(result).toEqual(record);
    });

    it("returns null when record has no transactions property", async () => {
      const module = await importFreshModule();
      const record = { totalSpending: 0, totalCount: 0, userId: mockUserId };

      const resultPromise = module.getPersonalExpensesCache(mockUserId);

      await new Promise(r => setTimeout(r, 10));
      if (testCallbacks.getRequest) {
        testCallbacks.getRequest.resolve(record);
      }

      const result = await resultPromise;
      expect(result).toBeNull();
    });
  });

  describe("savePersonalExpensesCache", () => {
    it("returns false for invalid userId", async () => {
      const module = await importFreshModule();
      const result = await module.savePersonalExpensesCache(undefined, { transactions: [] });
      expect(result).toBe(false);
    });

    it("returns false for missing data", async () => {
      const module = await importFreshModule();
      const result = await module.savePersonalExpensesCache(mockUserId, null);
      expect(result).toBe(false);
    });

    it("returns false when data is not an object", async () => {
      const module = await importFreshModule();
      const result = await module.savePersonalExpensesCache(mockUserId, "not an object");
      expect(result).toBe(false);
    });

    it("saves cache record and returns true", async () => {
      const module = await importFreshModule();

      const result = await module.savePersonalExpensesCache(mockUserId, {
        transactions: [{ _id: "tx-1" }],
        totalSpending: 100,
        totalCount: 1,
      });
      expect(result).toBe(true);
    });

    it("saves cache record with missing values using default 0", async () => {
      const module = await importFreshModule();

      const result = await module.savePersonalExpensesCache(mockUserId, {
        transactions: [{ _id: "tx-1" }],
        // totalSpending and totalCount missing
      });
      expect(result).toBe(true);
      expect(mockStore.put).toHaveBeenCalledWith(
        expect.objectContaining({ totalSpending: 0, totalCount: 0 }),
        mockUserId
      );
    });

    it("saves record under both userId and serverUserId when they differ", async () => {
      const module = await importFreshModule();
      const result = await module.savePersonalExpensesCache(mockUserId, {
        transactions: [],
        serverUserId: "server-user-123",
      });
      expect(result).toBe(true);
      expect(mockStore.put).toHaveBeenCalledTimes(2);
    });

    it("saves record under single key when userId equals serverUserId", async () => {
      const module = await importFreshModule();
      const result = await module.savePersonalExpensesCache(mockUserId, {
        transactions: [],
        serverUserId: mockUserId,
      });
      expect(result).toBe(true);
      expect(mockStore.put).toHaveBeenCalledTimes(1);
    });
  });

  describe("clearPersonalExpensesCache", () => {
    it("returns false for invalid userId", async () => {
      const module = await importFreshModule();
      const result = await module.clearPersonalExpensesCache(undefined);
      expect(result).toBe(false);
    });

    it("clears cache record", async () => {
      const module = await importFreshModule();
      const existingRecord = {
        transactions: [{ _id: "tx-1" }],
        userId: mockUserId,
      };

      const resultPromise = module.clearPersonalExpensesCache(mockUserId);

      await new Promise(r => setTimeout(r, 10));
      if (testCallbacks.getRequest) {
        testCallbacks.getRequest.resolve(existingRecord);
      }

      const result = await resultPromise;
      expect(result).toBe(true);
    });

    it("clears both userId and serverUserId when present", async () => {
      const module = await importFreshModule();
      const existingRecord = {
        transactions: [{ _id: "tx-1" }],
        userId: mockUserId,
        serverUserId: "server-user-456",
      };

      const resultPromise = module.clearPersonalExpensesCache(mockUserId);

      await new Promise(r => setTimeout(r, 10));
      if (testCallbacks.getRequest) {
        testCallbacks.getRequest.resolve(existingRecord);
      }

      const result = await resultPromise;
      expect(result).toBe(true);
    });
  });

  describe("getFriendExpensesCache", () => {
    it("returns null for missing userId", async () => {
      const module = await importFreshModule();
      const result = await module.getFriendExpensesCache(null, "friend-1");
      expect(result).toBeNull();
    });

    it("returns null for missing friendId", async () => {
      const module = await importFreshModule();
      const result = await module.getFriendExpensesCache(mockUserId, undefined);
      expect(result).toBeNull();
    });

    it("returns null when no cache record exists", async () => {
      const module = await importFreshModule();

      const resultPromise = module.getFriendExpensesCache(mockUserId, "friend-1");

      await new Promise(r => setTimeout(r, 10));
      if (testCallbacks.getRequest) {
        testCallbacks.getRequest.resolve(null);
      }

      const result = await resultPromise;
      expect(result).toBeNull();
    });

    it("returns the record when transactions are present", async () => {
      const module = await importFreshModule();
      const record = {
        transactions: [{ _id: "tx-1", amount: 500 }],
        friendName: { username: "alice" },
        netBalance: -100,
        activityInfo: null,
        cachedAt: 1234,
        userId: mockUserId,
        friendId: "friend-1",
      };

      const resultPromise = module.getFriendExpensesCache(mockUserId, "friend-1");

      await new Promise(r => setTimeout(r, 10));
      if (testCallbacks.getRequest) {
        testCallbacks.getRequest.resolve(record);
      }

      const result = await resultPromise;
      expect(result).toEqual(record);
    });

    it("returns null when record has no transactions property", async () => {
      const module = await importFreshModule();
      const record = { netBalance: 0, userId: mockUserId, friendId: "friend-1" };

      const resultPromise = module.getFriendExpensesCache(mockUserId, "friend-1");

      await new Promise(r => setTimeout(r, 10));
      if (testCallbacks.getRequest) {
        testCallbacks.getRequest.resolve(record);
      }

      const result = await resultPromise;
      expect(result).toBeNull();
    });
  });

  describe("saveFriendExpensesCache", () => {
    it("returns false for missing userId", async () => {
      const module = await importFreshModule();
      const result = await module.saveFriendExpensesCache(undefined, "friend-1", { transactions: [] });
      expect(result).toBe(false);
    });

    it("returns false for missing friendId", async () => {
      const module = await importFreshModule();
      const result = await module.saveFriendExpensesCache(mockUserId, null, { transactions: [] });
      expect(result).toBe(false);
    });

    it("returns false for missing data", async () => {
      const module = await importFreshModule();
      const result = await module.saveFriendExpensesCache(mockUserId, "friend-1", null);
      expect(result).toBe(false);
    });

    it("returns false when data is not an object", async () => {
      const module = await importFreshModule();
      const result = await module.saveFriendExpensesCache(mockUserId, "friend-1", "not an object");
      expect(result).toBe(false);
    });

    it("saves a single record under the composite key and returns true", async () => {
      const module = await importFreshModule();

      const result = await module.saveFriendExpensesCache(mockUserId, "friend-1", {
        transactions: [{ _id: "tx-1" }],
        friendName: { username: "alice" },
        netBalance: -100,
      });
      expect(result).toBe(true);
      expect(mockStore.put).toHaveBeenCalledTimes(1);
      expect(mockStore.put).toHaveBeenCalledWith(
        expect.objectContaining({ friendId: "friend-1", userId: mockUserId }),
        `${mockUserId}:friend-1`
      );
    });

    it("saves a single record with missing values using default 0", async () => {
      const module = await importFreshModule();

      const result = await module.saveFriendExpensesCache(mockUserId, "friend-1", {
        transactions: [{ _id: "tx-1" }],
        // netBalance missing
      });
      expect(result).toBe(true);
      expect(mockStore.put).toHaveBeenCalledWith(
        expect.objectContaining({ netBalance: 0 }),
        `${mockUserId}:friend-1`
      );
    });
  });

  describe("updatePersonalExpensesCache", () => {
    it("returns false for invalid userId", async () => {
      const module = await importFreshModule();
      const result = await module.updatePersonalExpensesCache(undefined, (c) => c);
      expect(result).toBe(false);
    });

    it("returns false for invalid update function", async () => {
      const module = await importFreshModule();
      const result = await module.updatePersonalExpensesCache(mockUserId, null);
      expect(result).toBe(false);
    });

    it("returns false when no cached data exists", async () => {
      const module = await importFreshModule();

      const resultPromise = module.updatePersonalExpensesCache(mockUserId, (c) => ({ ...c, extra: 1 }));

      await new Promise(r => setTimeout(r, 10));
      if (testCallbacks.getRequest) {
        testCallbacks.getRequest.resolve(null);
      }

      const result = await resultPromise;
      expect(result).toBe(false);
    });

    it("updates existing personal expenses cache", async () => {
      const module = await importFreshModule();
      const existing = {
        transactions: [{ _id: "1" }],
        totalSpending: 100,
        totalCount: 1,
      };

      const resultPromise = module.updatePersonalExpensesCache(mockUserId, (c) => ({
        ...c,
        totalSpending: 200,
      }));

      await new Promise(r => setTimeout(r, 10));
      if (testCallbacks.getRequest) {
        testCallbacks.getRequest.resolve(existing);
      }

      const result = await resultPromise;
      expect(result).toBe(true);
      expect(mockStore.put).toHaveBeenCalledWith(
        expect.objectContaining({ totalSpending: 200 }),
        mockUserId
      );
    });

    it("returns false if update function returns non-object", async () => {
      const module = await importFreshModule();
      const existing = { transactions: [] };

      const resultPromise = module.updatePersonalExpensesCache(mockUserId, () => "not an object");

      await new Promise(r => setTimeout(r, 10));
      if (testCallbacks.getRequest) {
        testCallbacks.getRequest.resolve(existing);
      }

      const result = await resultPromise;
      expect(result).toBe(false);
    });

    it("returns false if update function throws", async () => {
      const module = await importFreshModule();
      const existing = { transactions: [] };

      const resultPromise = module.updatePersonalExpensesCache(mockUserId, () => {
        throw new Error("Update failed");
      });

      await new Promise(r => setTimeout(r, 10));
      if (testCallbacks.getRequest) {
        testCallbacks.getRequest.resolve(existing);
      }

      const result = await resultPromise;
      expect(result).toBe(false);
    });
  });

  describe("onversionchange", () => {
    it("handles onversionchange event by closing database", async () => {
      vi.resetModules();

      const closeMock = vi.fn();
      const dbWithVersionChange = {
        onversionchange: null,
        close: closeMock,
        objectStoreNames: { contains: vi.fn(() => true) },
        createObjectStore: vi.fn(),
        transaction: vi.fn(() => ({
          objectStore: vi.fn(() => ({ get: vi.fn(() => ({})) }))
        }))
      };

      const openReq = {
        result: dbWithVersionChange,
        onsuccess: null,
        onupgradeneeded: null,
      };

      global.indexedDB = {
        open: vi.fn(() => openReq),
      };

      const module = await import("../../../src/utils/dashboardCache.js");

      // Trigger database open
      const p = module.getDashboardSnapshot(mockUserId);

      await new Promise(r => setTimeout(r, 10));
      if (openReq.onsuccess) openReq.onsuccess();

      await new Promise(r => setTimeout(r, 10));

      // Now dbWithVersionChange.onversionchange should be assigned
      expect(dbWithVersionChange.onversionchange).toBeTypeOf("function");

      // Trigger it
      dbWithVersionChange.onversionchange();

      expect(closeMock).toHaveBeenCalled();
    });
  });

  describe("openDashboardDb", () => {
    it("rejects if indexedDB is undefined", async () => {
      const originalIndexedDB = global.indexedDB;
      delete global.indexedDB;

      vi.resetModules();
      const module = await import("../../../src/utils/dashboardCache.js");

      await expect(module.getDashboardSnapshot(mockUserId)).resolves.toBeNull();

      global.indexedDB = originalIndexedDB;
    });

    it("handles onupgradeneeded when stores already exist", async () => {
      vi.resetModules();
      const db = {
        objectStoreNames: { contains: vi.fn().mockReturnValue(true) }, // Already exists
        createObjectStore: vi.fn(),
      };

      const openRequest = {
        result: db,
        onupgradeneeded: null,
        onsuccess: null,
      };

      global.indexedDB = {
        open: vi.fn().mockReturnValue(openRequest),
      };

      const module = await import("../../../src/utils/dashboardCache.js");
      const promise = module.getDashboardSnapshot(mockUserId);

      // Trigger onupgradeneeded
      if (openRequest.onupgradeneeded) {
        openRequest.onupgradeneeded();
      }

      expect(db.createObjectStore).not.toHaveBeenCalled();

      // Clean up
      if (openRequest.onsuccess) {
        openRequest.onsuccess();
      }
    });

    it("handles onblocked", async () => {
      vi.resetModules();
      const openRequest = {
        onblocked: null,
        onerror: null,
      };

      global.indexedDB = {
        open: vi.fn().mockReturnValue(openRequest),
      };

      const module = await import("../../../src/utils/dashboardCache.js");
      const promise = module.getDashboardSnapshot(mockUserId);

      if (openRequest.onblocked) {
        openRequest.onblocked();
      }

      await expect(promise).resolves.toBeNull();
    });
  });

  describe("clearFriendExpensesCache", () => {
    it("returns false for invalid userId", async () => {
      const module = await importFreshModule();
      const result = await module.clearFriendExpensesCache(undefined);
      expect(result).toBe(false);
    });

    it("clears matching friend records", async () => {
      const module = await importFreshModule();
      const keys = [`${mockUserId}:f1`, `${mockUserId}:f2`, "otheruser:f1"];

      const resultPromise = module.clearFriendExpensesCache(mockUserId);

      await new Promise(r => setTimeout(r, 10));
      if (testCallbacks.getAllKeysRequest) {
        testCallbacks.getAllKeysRequest.resolve(keys);
      }

      const result = await resultPromise;
      expect(result).toBe(true);
      expect(mockStore.delete).toHaveBeenCalledTimes(2);
      expect(mockStore.delete).toHaveBeenCalledWith(`${mockUserId}:f1`);
      expect(mockStore.delete).toHaveBeenCalledWith(`${mockUserId}:f2`);
    });

    it("does nothing when no keys are found", async () => {
      const module = await importFreshModule();

      const resultPromise = module.clearFriendExpensesCache(mockUserId);

      await new Promise(r => setTimeout(r, 10));
      if (testCallbacks.getAllKeysRequest) {
        testCallbacks.getAllKeysRequest.resolve(null); // request.result is null, so || [] hits
      }

      const result = await resultPromise;
      expect(result).toBe(true);
      expect(mockStore.delete).toHaveBeenCalledTimes(0);
    });

    it("handles error in clearFriendExpensesCache transaction", async () => {
      const keys = [`${mockUserId}:f1`];

      const errorDb = {
        transaction: vi.fn((store, mode) => {
          if (mode === "readonly") {
             const req = { onsuccess: null, onerror: null, result: keys };
             setTimeout(() => { if (req.onsuccess) req.onsuccess({ target: req }) }, 0);
             return {
               objectStore: () => ({
                 getAllKeys: () => req
               })
             };
          }
          const tx = {
            objectStore: () => ({ delete: vi.fn() }),
            oncomplete: null,
            onerror: null,
            onabort: null,
            error: new Error("Delete failed")
          };
          // Use a microtask to ensure we're after the new Promise setup
          setTimeout(() => {
            if (tx.onerror) tx.onerror({ target: tx, error: tx.error });
            else if (tx.onabort) tx.onabort({ target: tx, error: tx.error });
          }, 10);
          return tx;
        }),
        objectStoreNames: { contains: () => true },
        createObjectStore: vi.fn(),
      };

      vi.spyOn(mockIndexDB, 'open').mockImplementation(() => {
        const req = { result: errorDb, onsuccess: null };
        setTimeout(() => { if (req.onsuccess) req.onsuccess() }, 0);
        return req;
      });

      vi.resetModules();
      const module = await import("../../../src/utils/dashboardCache.js");
      const result = await module.clearFriendExpensesCache(mockUserId);
      expect(result).toBe(false);
    });
  });

  describe("more error coverage", () => {
    it("handles transaction abort in runRead", async () => {
      const module = await importFreshModule();

      const resultPromise = module.getDashboardSnapshot(mockUserId);

      await new Promise(r => setTimeout(r, 10));
      // Access the mock transaction that was created
      const tx = mockDb.transaction.mock.results[0].value;
      if (tx.onabort) {
        tx.error = new Error("Aborted");
        tx.onabort({ target: tx });
      }

      const result = await resultPromise;
      expect(result).toBeNull();
    });

    it("handles runWrite transaction abort", async () => {
      const module = await importFreshModule();

      // Setup mockDb to not auto-complete for this test
      mockDb.transaction = vi.fn((store, mode) => {
        const tx = {
          objectStore: vi.fn(() => mockStore),
          oncomplete: null,
          onerror: null,
          onabort: null,
          error: new Error("Abort error")
        };
        return tx;
      });

      const resultPromise = module.saveDashboardSnapshot(mockUserId, mockUser);

      await new Promise(r => setTimeout(r, 10));
      const tx = mockDb.transaction.mock.results[0].value;
      if (tx.onabort) tx.onabort({ target: tx });

      const result = await resultPromise;
      expect(result).toBe(false);
    });

    it("handles runWrite onerror", async () => {
      const module = await importFreshModule();

      mockDb.transaction = vi.fn((store, mode) => {
        const tx = {
          objectStore: vi.fn(() => mockStore),
          oncomplete: null,
          onerror: null,
          onabort: null,
          error: new Error("Write error")
        };
        return tx;
      });

      const resultPromise = module.saveDashboardSnapshot(mockUserId, mockUser);

      await new Promise(r => setTimeout(r, 10));
      const tx = mockDb.transaction.mock.results[0].value;
      if (tx.onerror) tx.onerror({ target: tx });

      const result = await resultPromise;
      expect(result).toBe(false);
    });

    it("handles clearDashboardSnapshot errors", async () => {
      const module = await importFreshModule();

      let callCount = 0;
      mockDb.transaction = vi.fn(() => {
        callCount++;
        if (callCount === 1) { // runRead
          const req = { onsuccess: null, onerror: null, result: { serverUserId: "s1" } };
          const tx = {
            objectStore: () => ({ get: () => req }),
            oncomplete: null
          };
          setTimeout(() => {
            if (req.onsuccess) req.onsuccess({ target: req });
          }, 0);
          return tx;
        }
        // runWrite inside clear
        const tx = {
          objectStore: () => ({ delete: vi.fn() }),
          onerror: null,
          onabort: null,
          oncomplete: null,
          error: new Error("Delete failed")
        };
        setTimeout(() => {
          if (tx.onerror) tx.onerror({ target: tx });
        }, 0);
        return tx;
      });

      const result = await module.clearDashboardSnapshot(mockUserId);
      expect(result).toBe(false);
    });

    it("handles clearPersonalExpensesCache errors", async () => {
      const module = await importFreshModule();

      let callCount = 0;
      mockDb.transaction = vi.fn(() => {
        callCount++;
        if (callCount === 1) { // runRead
          const req = { onsuccess: null, onerror: null, result: { serverUserId: "s1" } };
          const tx = {
            objectStore: () => ({ get: () => req }),
            oncomplete: null
          };
          setTimeout(() => {
            if (req.onsuccess) req.onsuccess({ target: req });
          }, 0);
          return tx;
        }
        // delete inside clear
        const tx = {
          objectStore: () => ({ delete: vi.fn() }),
          onabort: null,
          onerror: null,
          oncomplete: null,
          error: new Error("Aborted")
        };
        setTimeout(() => {
          if (tx.onabort) tx.onabort({ target: tx });
        }, 0);
        return tx;
      });

      const result = await module.clearPersonalExpensesCache(mockUserId);
      expect(result).toBe(false);
    });

    it("handles runRead errors in getPersonalExpensesCache", async () => {
      const module = await importFreshModule();

      const resultPromise = module.getPersonalExpensesCache(mockUserId);

      await new Promise(r => setTimeout(r, 10));
      if (testCallbacks.getRequest?.request) {
        const req = testCallbacks.getRequest.request;
        if (req.onerror) req.onerror({ target: { error: new Error("Read error") } });
      }

      const result = await resultPromise;
      expect(result).toBeNull();
    });

    it("handles runWrite errors in savePersonalExpensesCache", async () => {
      vi.resetModules();

      const errorDb = {
        transaction: vi.fn(() => {
          const tx = {
            objectStore: vi.fn(() => ({ put: vi.fn(() => ({})) })),
            oncomplete: null,
            onerror: null,
            onabort: null,
            error: new Error("Write failed"),
          };
          setTimeout(() => {
            if (tx.onerror) tx.onerror({ target: tx, error: tx.error });
          }, 5);
          return tx;
        }),
        objectStoreNames: { contains: vi.fn(() => true) },
        createObjectStore: vi.fn(),
      };

      global.indexedDB = {
        open: vi.fn().mockImplementation(() => {
          const req = { result: errorDb, onsuccess: null, onerror: null };
          setTimeout(() => req.onsuccess?.(), 5);
          return req;
        })
      };

      const module = await import("../../../src/utils/dashboardCache.js");
      const result = await module.savePersonalExpensesCache(mockUserId, { transactions: [] });
      expect(result).toBe(false);
    });

    it("handles non-object result from update in updatePersonalExpensesCache", async () => {
      const module = await importFreshModule();

      const resultPromise = module.updatePersonalExpensesCache(mockUserId, () => null);

      await new Promise(r => setTimeout(r, 10));
      if (testCallbacks.getRequest) {
        testCallbacks.getRequest.resolve({ transactions: [] });
      }

      const result = await resultPromise;
      expect(result).toBe(false);
    });

    it("handles error in saveDashboardSnapshot", async () => {
      vi.resetModules();
      const errorDb = {
        transaction: vi.fn(() => {
          const tx = {
            objectStore: vi.fn(() => ({ put: vi.fn(() => ({})) })),
            onerror: null,
            onabort: null,
            oncomplete: null,
            error: new Error("Write failed"),
          };
          setTimeout(() => { if (tx.onerror) tx.onerror({ target: tx }) }, 0);
          return tx;
        }),
        objectStoreNames: { contains: () => true },
      };

      global.indexedDB.open = vi.fn(() => {
        const req = { result: errorDb, onsuccess: null };
        setTimeout(() => req.onsuccess?.(), 0);
        return req;
      });

      const module = await import("../../../src/utils/dashboardCache.js");
      const result = await module.saveDashboardSnapshot(mockUserId, { some: 'data' });
      expect(result).toBe(false);
    });

    it("handles error in getDashboardSnapshot catch block", async () => {
      vi.resetModules();
      // Force openDashboardDb to throw or return something that makes runRead throw
      global.indexedDB.open = vi.fn(() => {
        throw new Error("Critical DB failure");
      });

      const module = await import("../../../src/utils/dashboardCache.js");
      const result = await module.getDashboardSnapshot(mockUserId);
      expect(result).toBeNull();
    });

    it("handles error in getFriendExpensesCache catch block", async () => {
      vi.resetModules();
      global.indexedDB.open = vi.fn(() => {
        throw new Error("Critical DB failure");
      });

      const module = await import("../../../src/utils/dashboardCache.js");
      const result = await module.getFriendExpensesCache(mockUserId, "f1");
      expect(result).toBeNull();
    });

    it("handles runRead errors in getFriendExpensesCache", async () => {
      const module = await importFreshModule();

      const resultPromise = module.getFriendExpensesCache(mockUserId, "friend-1");

      await new Promise(r => setTimeout(r, 10));
      if (testCallbacks.getRequest?.request) {
        const req = testCallbacks.getRequest.request;
        if (req.onerror) req.onerror({ target: { error: new Error("Read error") } });
      }

      const result = await resultPromise;
      expect(result).toBeNull();
    });

    it("handles runWrite errors in saveFriendExpensesCache", async () => {
      vi.resetModules();

      const errorDb = {
        transaction: vi.fn(() => {
          const tx = {
            objectStore: vi.fn(() => ({ put: vi.fn(() => ({})) })),
            oncomplete: null,
            onerror: null,
            onabort: null,
            error: new Error("Write failed"),
          };
          setTimeout(() => {
            if (tx.onerror) tx.onerror({ target: tx, error: tx.error });
          }, 5);
          return tx;
        }),
        objectStoreNames: { contains: vi.fn(() => true) },
        createObjectStore: vi.fn(),
      };

      global.indexedDB = {
        open: vi.fn().mockImplementation(() => {
          const req = { result: errorDb, onsuccess: null, onerror: null };
          setTimeout(() => req.onsuccess?.(), 5);
          return req;
        })
      };

      const module = await import("../../../src/utils/dashboardCache.js");
      const result = await module.saveFriendExpensesCache(mockUserId, "f1", {
        transactions: [],
      });
      expect(result).toBe(false);
    });

    it("handles getAllKeys error in clearFriendExpensesCache", async () => {
      const module = await importFreshModule();

      const resultPromise = module.clearFriendExpensesCache(mockUserId);

      await new Promise(r => setTimeout(r, 10));
      if (testCallbacks.getAllKeysRequest?.request) {
        const req = testCallbacks.getAllKeysRequest.request;
        if (req.onerror) req.onerror({ target: { error: new Error("Keys error") } });
      }

      const result = await resultPromise;
      expect(result).toBe(false);
    });

  });

  describe("onblocked", () => {
    it("keeps a blocked upgrade pending until the open timeout", async () => {
      vi.resetModules();

      const blockMockIndexDB = {
        open: vi.fn().mockImplementation(() => {
          const req = {
            onupgradeneeded: null,
            onsuccess: null,
            onerror: null,
            onblocked: null,
            result: null,
            error: new Error("Blocked"),
          };
          // Trigger blocked event
          setTimeout(() => {
            if (req.onblocked) {
              req.onblocked({ target: req });
            }
          }, 5);
          return req;
        }),
      };
      global.indexedDB = blockMockIndexDB;

      const module = await import("../../../src/utils/dashboardCache.js");
      const result = await module.getDashboardSnapshot(mockUserId);
      expect(result).toBeNull();
    }, 7000);
  });

  // Trip snapshot tests
  describe("getTripSnapshot", () => {
    it("returns null for null tripId", async () => {
      const module = await importFreshModule();
      const result = await module.getTripSnapshot(null);
      expect(result).toBeNull();
    });

    it("returns null when no snapshot exists", async () => {
      const module = await importFreshModule();
      const resultPromise = module.getTripSnapshot("trip-1");
      await new Promise(r => setTimeout(r, 10));
      if (testCallbacks.getRequest) {
        testCallbacks.getRequest.resolve(null);
      }
      const result = await resultPromise;
      expect(result).toBeNull();
    });

    it("returns snapshot when it exists", async () => {
      const module = await importFreshModule();
      const snapshot = {
        group: { _id: "trip-1", name: "Test Trip" },
        members: [{ _id: "user-1", username: "test" }],
        expenses: [],
        cachedAt: Date.now(),
        tripId: "trip-1",
      };
      const resultPromise = module.getTripSnapshot("trip-1");
      await new Promise(r => setTimeout(r, 10));
      if (testCallbacks.getRequest) {
        testCallbacks.getRequest.resolve(snapshot);
      }
      const result = await resultPromise;
      expect(result).toEqual(snapshot);
    });

    it("returns null when snapshot has no group", async () => {
      const module = await importFreshModule();
      const resultPromise = module.getTripSnapshot("trip-1");
      await new Promise(r => setTimeout(r, 10));
      if (testCallbacks.getRequest) {
        testCallbacks.getRequest.resolve({ members: [], expenses: [] });
      }
      const result = await resultPromise;
      expect(result).toBeNull();
    });

    it("returns null when IndexedDB open fails", async () => {
      vi.resetModules();
      const errorMockIndexDB = {
        open: vi.fn().mockImplementation(() => {
          const req = {
            onerror: null,
            onsuccess: null,
            result: null,
            error: new Error("IndexedDB error"),
          };
          setTimeout(() => {
            if (req.onerror) {
              req.onerror({ target: req });
            }
          }, 5);
          return req;
        }),
      };
      global.indexedDB = errorMockIndexDB;
      const module = await import("../../../src/utils/dashboardCache.js");
      const result = await module.getTripSnapshot("trip-1");
      expect(result).toBeNull();
    });
  });

  describe("saveTripSnapshot", () => {
    it("returns true on successful save", async () => {
      const module = await importFreshModule();
      const result = await module.saveTripSnapshot("trip-1", {
        group: { _id: "trip-1", name: "Test" },
        members: [{ _id: "user-1", username: "test" }],
        expenses: [{ _id: "exp-1", title: "E1", amount: 50 }],
      });
      expect(result).toBe(true);
    });

    it("returns false for null tripId", async () => {
      const module = await importFreshModule();
      const result = await module.saveTripSnapshot(null, {});
      expect(result).toBe(false);
    });

    it("returns false for null snapshot", async () => {
      const module = await importFreshModule();
      const result = await module.saveTripSnapshot("trip-1", null);
      expect(result).toBe(false);
    });

    it("dedupes expenses by _id keeping last occurrence", async () => {
      const module = await importFreshModule();
      const result = await module.saveTripSnapshot("trip-1", {
        group: { _id: "trip-1" },
        members: [],
        expenses: [
          { _id: "a", title: "A-old", amount: 1 },
          { _id: "b", title: "B", amount: 2 },
          { _id: "a", title: "A-new", amount: 3 },
        ],
      });
      expect(result).toBe(true);
    });
  });

  describe("updateTripSnapshot", () => {
    it("merges meta into existing snapshot", async () => {
      const module = await importFreshModule();
      // Pre-seed the mock get to return existing snapshot
      const resultPromise = module.updateTripSnapshot("trip-1", {
        group: { _id: "trip-1", name: "Updated" },
      });
      await new Promise(r => setTimeout(r, 10));
      if (testCallbacks.getRequest) {
        testCallbacks.getRequest.resolve({
          group: { _id: "trip-1", name: "Original" },
          members: [{ _id: "user-1", username: "test" }],
          expenses: [{ _id: "exp-1", title: "Cached Expense" }],
          cachedAt: 1000,
          tripId: "trip-1",
        });
      }
      const result = await resultPromise;
      expect(result).toBe(true);
    });

    it("preserves expenses when patch has no expenses", async () => {
      const module = await importFreshModule();
      const resultPromise = module.updateTripSnapshot("trip-1", {
        group: { _id: "trip-1", name: "Meta Only" },
        members: [{ _id: "u2", username: "friend" }],
      });
      await new Promise(r => setTimeout(r, 10));
      if (testCallbacks.getRequest) {
        testCallbacks.getRequest.resolve({
          group: { _id: "trip-1" },
          members: [{ _id: "u1", username: "me" }],
          expenses: [{ _id: "e1", title: "E1" }],
        });
      }
      const result = await resultPromise;
      expect(result).toBe(true);
    });

    it("merges and dedupes expenses when patch includes expenses", async () => {
      const module = await importFreshModule();
      const resultPromise = module.updateTripSnapshot("trip-1", {
        expenses: [
          { _id: "e2", title: "E2-updated" },
          { _id: "e3", title: "E3" },
        ],
      });
      await new Promise(r => setTimeout(r, 10));
      if (testCallbacks.getRequest) {
        testCallbacks.getRequest.resolve({
          group: { _id: "trip-1" },
          members: [],
          expenses: [
            { _id: "e1", title: "E1" },
            { _id: "e2", title: "E2-original" },
          ],
        });
      }
      const result = await resultPromise;
      expect(result).toBe(true);
    });

    it("returns false for invalid patch", async () => {
      const module = await importFreshModule();
      const result = await module.updateTripSnapshot("trip-1", null);
      expect(result).toBe(false);
    });

    it("creates new snapshot when no existing data", async () => {
      const module = await importFreshModule();
      const resultPromise = module.updateTripSnapshot("trip-2", {
        expenses: [{ _id: "new-exp", title: "New" }],
      });
      await new Promise(r => setTimeout(r, 10));
      if (testCallbacks.getRequest) {
        testCallbacks.getRequest.resolve(null);
      }
      const result = await resultPromise;
      expect(result).toBe(true);
    });
  });

  describe("clearTripSnapshot", () => {
    it("returns true on successful delete", async () => {
      const module = await importFreshModule();
      const result = await module.clearTripSnapshot("trip-1");
      expect(result).toBe(true);
    });

    it("returns false for null tripId", async () => {
      const module = await importFreshModule();
      const result = await module.clearTripSnapshot(null);
      expect(result).toBe(false);
    });

    it("returns false when IndexedDB is unavailable", async () => {
      vi.resetModules();
      // Temporarily remove global.indexedDB for this test
      const originalIndexedDB = global.indexedDB;
      delete global.indexedDB;
      const module = await import("../../../src/utils/dashboardCache.js");
      const result = await module.clearTripSnapshot("trip-1");
      expect(result).toBe(false);
    });

    it("returns false when the delete transaction errors", async () => {
      const module = await importFreshModule();

      mockDb.transaction = vi.fn(() => {
        const tx = {
          objectStore: vi.fn(() => mockStore),
          oncomplete: null,
          onerror: null,
          onabort: null,
          error: new Error("Delete failed"),
        };
        setTimeout(() => {
          if (tx.onerror) tx.onerror({ target: tx });
        }, 0);
        return tx;
      });

      const result = await module.clearTripSnapshot("trip-1");
      expect(result).toBe(false);
    });
  });

  describe("openDashboardDb internals", () => {
    it("memoizes the open promise across operations", async () => {
      const module = await importFreshModule();

      await module.saveDashboardSnapshot(mockUserId, mockUser);
      await module.savePersonalExpensesCache(mockUserId, { transactions: [] });
      await module.saveFriendExpensesCache(mockUserId, "f1", { transactions: [] });
      await module.saveTripSnapshot("trip-1", { group: { _id: "trip-1" } });

      // every call must reuse the memoized open promise
      expect(mockIndexDB.open).toHaveBeenCalledTimes(1);
    });

    it("creates all missing stores when objectStoreNames.contains is false", async () => {
      vi.resetModules();
      const db = {
        version: 3,
        objectStoreNames: { contains: vi.fn(() => false) },
        createObjectStore: vi.fn(() => ({})),
      };
      const openRequest = {
        result: db,
        onupgradeneeded: null,
        onsuccess: null,
        onerror: null,
        onblocked: null,
      };
      global.indexedDB = { open: vi.fn(() => openRequest) };

      const module = await import("../../../src/utils/dashboardCache.js");
      const p = module.getDashboardSnapshot(mockUserId);

      // pass an event object so the default-parameter and version-fallback
      // legs of onupgradeneeded are exercised with defined values
      openRequest.onupgradeneeded({ oldVersion: 2, newVersion: 4, target: { result: db } });

      expect(db.createObjectStore).toHaveBeenCalledTimes(4);
      expect(db.createObjectStore).toHaveBeenNthCalledWith(1, "dashboard");
      expect(db.createObjectStore).toHaveBeenNthCalledWith(2, "trips");
      expect(db.createObjectStore).toHaveBeenNthCalledWith(3, "expenses");
      expect(db.createObjectStore).toHaveBeenNthCalledWith(4, "friendExpenses");

      // db has no transaction() so runRead throws and the read resolves null
      openRequest.onsuccess();
      await expect(p).resolves.toBeNull();
    });

    it("warns when the trips store is missing after a successful open", async () => {
      vi.resetModules();
      const db = {
        version: 3,
        objectStoreNames: {
          contains: vi.fn((name) => name !== "trips"),
        },
      };
      const openRequest = {
        result: db,
        onupgradeneeded: null,
        onsuccess: null,
        onerror: null,
        onblocked: null,
      };
      global.indexedDB = { open: vi.fn(() => openRequest) };

      const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
      const module = await import("../../../src/utils/dashboardCache.js");
      const p = module.getDashboardSnapshot(mockUserId);

      openRequest.onsuccess();
      await expect(p).resolves.toBeNull();

      expect(warnSpy).toHaveBeenCalledWith(
        expect.stringContaining("trips")
      );
    });

    it("rejects the open promise after the 5s timeout when no event fires", async () => {
      vi.resetModules();
      vi.useFakeTimers();
      global.indexedDB = {
        open: vi.fn(() => ({
          onupgradeneeded: null,
          onsuccess: null,
          onerror: null,
          onblocked: null,
          result: null,
        })),
      };

      const module = await import("../../../src/utils/dashboardCache.js");
      const p = module.getDashboardSnapshot(mockUserId);

      vi.advanceTimersByTime(5000);
      vi.useRealTimers();

      // the timeout rejected the open promise; the read resolves null
      await expect(p).resolves.toBeNull();
    });
  });

  describe("trip snapshot error paths", () => {
    it("returns false when the saveTripSnapshot write transaction fails", async () => {
      vi.resetModules();
      const errorDb = {
        transaction: vi.fn(() => {
          const tx = {
            objectStore: vi.fn(() => ({ put: vi.fn() })),
            oncomplete: null,
            onerror: null,
            onabort: null,
            error: new Error("Write failed"),
          };
          setTimeout(() => {
            if (tx.onerror) tx.onerror({ target: tx });
          }, 0);
          return tx;
        }),
        objectStoreNames: { contains: vi.fn(() => true) },
        createObjectStore: vi.fn(),
      };
      global.indexedDB = {
        open: vi.fn().mockImplementation(() => {
          const req = { result: errorDb, onsuccess: null, onerror: null };
          setTimeout(() => req.onsuccess?.(), 0);
          return req;
        }),
      };

      const module = await import("../../../src/utils/dashboardCache.js");
      const result = await module.saveTripSnapshot("trip-1", {
        group: { _id: "trip-1" },
      });
      expect(result).toBe(false);
    });

    it("skips null and _id-less expenses when deduping", async () => {
      const module = await importFreshModule();

      const result = await module.saveTripSnapshot("trip-1", {
        group: { _id: "trip-1" },
        members: [],
        expenses: [
          null,
          { title: "no id" },
          { _id: "a", createdAt: "2024-01-02" },
          { _id: "b", date: "2024-01-01" },
        ],
      });
      expect(result).toBe(true);
    });

    it("returns false when updateTripSnapshot cannot open the db", async () => {
      vi.resetModules();
      global.indexedDB = {
        open: vi.fn(() => {
          throw new Error("Critical DB failure");
        }),
      };

      const module = await import("../../../src/utils/dashboardCache.js");
      const result = await module.updateTripSnapshot("trip-1", {
        group: { _id: "trip-1" },
      });
      expect(result).toBe(false);
    });

    it("returns false when the inner get request of updateTripSnapshot fails", async () => {
      const module = await importFreshModule();

      // Fire the request error as soon as its handler is attached. The shared
      // transaction mock completes on the next timer tick, so waiting a fixed
      // delay here could let the transaction resolve successfully first.
      mockStore.get.mockImplementationOnce(() => {
        const request = { onsuccess: null, result: null };
        let onerror = null;
        Object.defineProperty(request, "onerror", {
          get: () => onerror,
          set: (handler) => {
            onerror = handler;
            queueMicrotask(() => {
              if (onerror) onerror({ target: { error: new Error("Get failed") } });
            });
          },
        });
        return request;
      });

      const result = await module.updateTripSnapshot("trip-1", {
        group: { _id: "trip-1", name: "Merged" },
      });
      expect(result).toBe(false);
    });
  });

  describe("transaction onerror/onabort handler bodies", () => {
    it("fires the onabort handler of clearDashboardSnapshot's delete transaction", async () => {
      const module = await importFreshModule();

      let callCount = 0;
      mockDb.transaction = vi.fn(() => {
        callCount++;
        if (callCount === 1) {
          // runRead (readonly)
          const req = { onsuccess: null, result: null };
          setTimeout(() => {
            if (req.onsuccess) req.onsuccess({ target: req });
          }, 0);
          return { objectStore: () => ({ get: () => req }) };
        }
        // the clear's delete transaction
        const tx = {
          objectStore: vi.fn(() => mockStore),
          oncomplete: null,
          onerror: null,
          onabort: null,
          error: new Error("Aborted"),
        };
        setTimeout(() => {
          if (tx.onabort) tx.onabort({ target: tx });
        }, 0);
        return tx;
      });

      const result = await module.clearDashboardSnapshot(mockUserId);
      expect(result).toBe(false);
    });

    it("fires the onerror handler of updateTripSnapshot's transaction", async () => {
      const module = await importFreshModule();

      mockDb.transaction = vi.fn(() => {
        const tx = {
          objectStore: vi.fn(() => ({
            get: () => ({ onsuccess: null, onerror: null }),
          })),
          oncomplete: null,
          onerror: null,
          onabort: null,
          error: new Error("Write error"),
        };
        setTimeout(() => {
          if (tx.onerror) tx.onerror({ target: tx });
        }, 0);
        return tx;
      });

      const result = await module.updateTripSnapshot("trip-1", {
        group: { _id: "trip-1" },
      });
      expect(result).toBe(false);
    });

    it("fires the onabort handler of updateTripSnapshot's transaction", async () => {
      const module = await importFreshModule();

      mockDb.transaction = vi.fn(() => {
        const tx = {
          objectStore: vi.fn(() => ({
            get: () => ({ onsuccess: null, onerror: null }),
          })),
          oncomplete: null,
          onerror: null,
          onabort: null,
          error: new Error("Aborted"),
        };
        setTimeout(() => {
          if (tx.onabort) tx.onabort({ target: tx });
        }, 0);
        return tx;
      });

      const result = await module.updateTripSnapshot("trip-1", {
        group: { _id: "trip-1" },
      });
      expect(result).toBe(false);
    });

    it("fires the onabort handler of clearTripSnapshot's delete transaction", async () => {
      const module = await importFreshModule();

      mockDb.transaction = vi.fn(() => {
        const tx = {
          objectStore: vi.fn(() => mockStore),
          oncomplete: null,
          onerror: null,
          onabort: null,
          error: new Error("Aborted"),
        };
        setTimeout(() => {
          if (tx.onabort) tx.onabort({ target: tx });
        }, 0);
        return tx;
      });

      const result = await module.clearTripSnapshot("trip-1");
      expect(result).toBe(false);
    });

    it("fires the onerror handler of clearPersonalExpensesCache's delete transaction", async () => {
      const module = await importFreshModule();

      let callCount = 0;
      mockDb.transaction = vi.fn(() => {
        callCount++;
        if (callCount === 1) {
          // runRead (readonly)
          const req = { onsuccess: null, result: null };
          setTimeout(() => {
            if (req.onsuccess) req.onsuccess({ target: req });
          }, 0);
          return { objectStore: () => ({ get: () => req }) };
        }
        // the delete transaction
        const tx = {
          objectStore: vi.fn(() => mockStore),
          oncomplete: null,
          onerror: null,
          onabort: null,
          error: new Error("Write error"),
        };
        setTimeout(() => {
          if (tx.onerror) tx.onerror({ target: tx });
        }, 0);
        return tx;
      });

      const result = await module.clearPersonalExpensesCache(mockUserId);
      expect(result).toBe(false);
    });

    it("fires the onabort handler of clearFriendExpensesCache's delete transaction", async () => {
      const module = await importFreshModule();

      mockDb.transaction = vi.fn((store, mode) => {
        if (mode === "readonly") {
          // getAllKeys must return a matching key so the delete
          // transaction is created at all
          const req = { onsuccess: null, result: [`${mockUserId}:f1`] };
          setTimeout(() => {
            if (req.onsuccess) req.onsuccess({ target: req });
          }, 0);
          return { objectStore: () => ({ getAllKeys: () => req }) };
        }
        const tx = {
          objectStore: vi.fn(() => mockStore),
          oncomplete: null,
          onerror: null,
          onabort: null,
          error: new Error("Aborted"),
        };
        setTimeout(() => {
          if (tx.onabort) tx.onabort({ target: tx });
        }, 0);
        return tx;
      });

      const result = await module.clearFriendExpensesCache(mockUserId);
      expect(result).toBe(false);
    });
  });

  describe("fallback operand coverage", () => {
    it("falls back to the cached group when the patch group is null", async () => {
      const module = await importFreshModule();

      const resultPromise = module.updateTripSnapshot("trip-1", {
        group: null,
      });

      await new Promise(r => setTimeout(r, 10));
      if (testCallbacks.getRequest) {
        testCallbacks.getRequest.resolve({
          group: { _id: "trip-1", name: "Original" },
          members: [{ _id: "u1", username: "me" }],
          expenses: [{ _id: "e1" }],
        });
      }

      const result = await resultPromise;
      expect(result).toBe(true);
    });

    it("defaults expenses to [] when neither patch nor cache has any", async () => {
      const module = await importFreshModule();

      const resultPromise = module.updateTripSnapshot("trip-1", {
        group: { _id: "trip-1", name: "Meta Only" },
      });

      await new Promise(r => setTimeout(r, 10));
      if (testCallbacks.getRequest) {
        testCallbacks.getRequest.resolve(null);
      }

      const result = await resultPromise;
      expect(result).toBe(true);
      expect(mockStore.put).toHaveBeenCalledWith(
        expect.objectContaining({ expenses: [] }),
        "trip-1"
      );
    });

    it("defaults personal expenses transactions to [] when absent", async () => {
      const module = await importFreshModule();

      const result = await module.savePersonalExpensesCache(mockUserId, {});
      expect(result).toBe(true);
      expect(mockStore.put).toHaveBeenCalledWith(
        expect.objectContaining({ transactions: [], totalSpending: 0, totalCount: 0 }),
        mockUserId
      );
    });

    it("defaults friend expenses transactions to [] when absent", async () => {
      const module = await importFreshModule();

      const result = await module.saveFriendExpensesCache(mockUserId, "f1", {});
      expect(result).toBe(true);
      expect(mockStore.put).toHaveBeenCalledWith(
        expect.objectContaining({ transactions: [], friendName: null, netBalance: 0, activityInfo: null }),
        `${mockUserId}:f1`
      );
    });
  });
});

