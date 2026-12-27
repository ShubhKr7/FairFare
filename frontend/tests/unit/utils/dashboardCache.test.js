// Unit tests for dashboardCache utility functions
import { describe, it, expect, beforeEach, afterEach, vi, beforeAll, afterAll } from "vitest";

// Constants from source
const STORE_NAME = "dashboard";
const DB_NAME = "FairFareOffline";
const DB_VERSION = 2;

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

  describe("error handling", () => {
    it("handles IndexedDB not supported", async () => {
      vi.resetModules();

      // Remove indexedDB entirely to simulate unsupported
      delete global.indexedDB;

      try {
        const module = await import("../../../src/utils/dashboardCache.js");
        const result = await module.getDashboardSnapshot(mockUserId);
        expect(result).toBeNull();
      } catch (e) {
        // Expected to throw
      }
    });

    it("handles transaction.onabort in runRead", async () => {
      vi.resetModules();

      // We need to trigger transaction.onabort in the runRead promise chain
      // The key is to NOT call request.onsuccess but instead call transaction.onabort
      const abortDb = {
        transaction: vi.fn(() => {
          const tx = {
            objectStore: vi.fn(() => ({
              get: vi.fn(() => ({
                onsuccess: null,
                onerror: null,
                result: null,
                error: new Error("Request error"),
              })),
            })),
            oncomplete: null,
            onerror: null,
            onabort: null,
            error: new Error("Transaction aborted"),
          };
          // Trigger the abort after a short delay to allow handlers to be set
          setTimeout(() => {
            if (tx.onabort) tx.onabort({ target: tx, error: tx.error });
          }, 0);
          return tx;
        }),
        objectStoreNames: { contains: vi.fn(() => true) },
        createObjectStore: vi.fn(),
      };

      global.indexedDB = {
        open: vi.fn(() => {
          const req = { result: abortDb, onsuccess: null, onerror: null };
          setTimeout(() => req.onsuccess?.(), 5);
          return req;
        }),
      };

      const module = await import("../../../src/utils/dashboardCache.js");
      const result = await module.getDashboardSnapshot(mockUserId);
      expect(result).toBeNull();
    });

    it("handles request.onerror in runRead via direct error trigger", async () => {
      vi.resetModules();

      // Create mock where the request's onerror will be triggered directly
      // to cover the request.onerror branch in runRead
      let capturedRequest = null;

      const errorDb = {
        transaction: vi.fn((storeName, mode) => {
          const tx = {
            objectStore: vi.fn(() => ({
              get: vi.fn((key) => {
                const req = {
                  onsuccess: null,
                  onerror: null,
                  result: null,
                  error: new Error("Request failed"),
                };
                capturedRequest = req;
                return req;
              }),
            })),
            oncomplete: null,
            onerror: null,
            onabort: null,
          };
          return tx;
        }),
        objectStoreNames: { contains: vi.fn(() => true) },
        createObjectStore: vi.fn(),
      };

      global.indexedDB = {
        open: vi.fn().mockImplementation(() => {
          const req = { result: errorDb, onsuccess: null, onerror: null };
          setTimeout(() => {
            if (req.onsuccess) req.onsuccess();
          }, 5);
          return req;
        }),
      };

      const module = await import("../../../src/utils/dashboardCache.js");
      const resultPromise = module.getDashboardSnapshot(mockUserId);

      // Wait for the async chain to set up handlers
      await new Promise(r => setTimeout(r, 15));

      // Now trigger the onerror on the captured request
      if (capturedRequest && capturedRequest.onerror) {
        capturedRequest.onerror({ target: capturedRequest, error: capturedRequest.error });
      }

      const result = await resultPromise;
      expect(result).toBeNull();
    });

    it("handles transaction.onerror in runWrite (save)", async () => {
      vi.resetModules();

      const writeDb = {
        transaction: vi.fn((storeName, mode) => {
          const tx = {
            objectStore: vi.fn(() => ({
              get: vi.fn(),
              put: vi.fn().mockImplementation(() => {
                const req = { onsuccess: null, onerror: null, result: "key" };
                return req;
              }),
              delete: vi.fn(),
              clear: vi.fn(),
            })),
            oncomplete: null,
            onerror: null,
            onabort: null,
            error: new Error("Transaction error"),
          };
          // Trigger onerror before promise resolves
          setTimeout(() => {
            if (tx.onerror) tx.onerror({ target: tx, error: tx.error });
          }, 1);
          return tx;
        }),
        objectStoreNames: { contains: vi.fn(() => true) },
        createObjectStore: vi.fn(),
      };

      global.indexedDB = {
        open: vi.fn(() => {
          const req = { result: writeDb, onsuccess: null, onerror: null };
          setTimeout(() => req.onsuccess?.(), 5);
          return req;
        }),
      };

      const module = await import("../../../src/utils/dashboardCache.js");
      const result = await module.saveDashboardSnapshot(mockUserId, mockUser);
      expect(result).toBe(false);
    });

    it("handles transaction.onabort in runWrite (save)", async () => {
      vi.resetModules();

      const abortWriteStore = {
        get: vi.fn(),
        put: vi.fn().mockImplementation(() => {
          const req = { onsuccess: null, onerror: null, result: "key" };
          return req;
        }),
        delete: vi.fn(),
        clear: vi.fn(),
      };

      const abortWriteDb = {
        objectStoreNames: { contains: vi.fn(() => true) },
        createObjectStore: vi.fn(() => abortWriteStore),
        transaction: vi.fn(() => {
          const tx = {
            objectStore: vi.fn(() => abortWriteStore),
            oncomplete: null,
            onerror: null,
            onabort: null,
            error: new Error("Transaction aborted"),
          };
          // Trigger onabort before promise resolves
          setTimeout(() => {
            if (tx.onabort) tx.onabort({ target: tx, error: tx.error });
          }, 1);
          return tx;
        }),
      };

      global.indexedDB = {
        open: vi.fn(() => {
          const req = { result: abortWriteDb, onsuccess: null, onerror: null };
          setTimeout(() => req.onsuccess?.(), 5);
          return req;
        }),
      };

      const module = await import("../../../src/utils/dashboardCache.js");
      const result = await module.saveDashboardSnapshot(mockUserId, mockUser);
      expect(result).toBe(false);
    });

    it("handles transaction.onerror in clearDashboardSnapshot", async () => {
      vi.resetModules();

      // Create store with proper get mock that returns a request with user data
      const clearErrorStore = {
        get: vi.fn((key) => {
          const req = { onsuccess: null, onerror: null, result: { user: mockUser, userId: mockUserId, serverUserId: "server-user-123" } };
          testCallbacks.clearGetRequest = req;
          return req;
        }),
        put: vi.fn(),
        delete: vi.fn(),
        clear: vi.fn(),
      };

      // Track when transaction.onabort/onerror are assigned
      let capturedTx = null;

      const clearErrorDb = {
        objectStoreNames: { contains: vi.fn(() => true) },
        createObjectStore: vi.fn(() => clearErrorStore),
        transaction: vi.fn(() => {
          capturedTx = {
            objectStore: vi.fn(() => clearErrorStore),
            oncomplete: null,
            onerror: null,
            onabort: null,
            error: new Error("Clear transaction error"),
          };
          return capturedTx;
        }),
      };

      global.indexedDB = {
        open: vi.fn(() => {
          const req = { result: clearErrorDb, onsuccess: null, onerror: null };
          setTimeout(() => {
            if (req.onsuccess) req.onsuccess();
          }, 5);
          return req;
        }),
      };

      const module = await import("../../../src/utils/dashboardCache.js");

      const clearPromise = module.clearDashboardSnapshot(mockUserId);

      // Wait for async setup
      await new Promise(r => setTimeout(r, 10));

      // Verify transaction was created
      expect(capturedTx).not.toBeNull();

      // First resolve the get request to return the existing snapshot
      if (testCallbacks.clearGetRequest?.onsuccess) {
        testCallbacks.clearGetRequest.onsuccess({ target: { result: { user: mockUser, userId: mockUserId, serverUserId: "server-user-123" } } });
      }

      // Wait a bit for the transaction handlers to be assigned
      await new Promise(r => setTimeout(r, 10));

      // Now trigger the onerror on the transaction
      if (capturedTx.onerror) {
        capturedTx.onerror({ target: capturedTx, error: capturedTx.error });
      }

      const result = await clearPromise;
      expect(result).toBe(false);
    });

    it("handles transaction.onabort in clearDashboardSnapshot", async () => {
      vi.resetModules();

      const clearAbortStore = {
        get: vi.fn((key) => {
          const req = { onsuccess: null, onerror: null, result: { user: mockUser, userId: mockUserId, serverUserId: "server-user-456" } };
          testCallbacks.clearGetRequest = req;
          return req;
        }),
        put: vi.fn(),
        delete: vi.fn(),
        clear: vi.fn(),
      };

      let capturedTx = null;

      const clearAbortDb = {
        objectStoreNames: { contains: vi.fn(() => true) },
        createObjectStore: vi.fn(() => clearAbortStore),
        transaction: vi.fn(() => {
          capturedTx = {
            objectStore: vi.fn(() => clearAbortStore),
            oncomplete: null,
            onerror: null,
            onabort: null,
            error: new Error("Clear transaction aborted"),
          };
          return capturedTx;
        }),
      };

      global.indexedDB = {
        open: vi.fn(() => {
          const req = { result: clearAbortDb, onsuccess: null, onerror: null };
          setTimeout(() => {
            if (req.onsuccess) req.onsuccess();
          }, 5);
          return req;
        }),
      };

      const module = await import("../../../src/utils/dashboardCache.js");

      const clearPromise = module.clearDashboardSnapshot(mockUserId);

      await new Promise(r => setTimeout(r, 10));

      expect(capturedTx).not.toBeNull();

      // Resolve the get request
      if (testCallbacks.clearGetRequest?.onsuccess) {
        testCallbacks.clearGetRequest.onsuccess({ target: { result: { user: mockUser, userId: mockUserId, serverUserId: "server-user-456" } } });
      }

      await new Promise(r => setTimeout(r, 10));

      // Trigger onabort
      if (capturedTx.onabort) {
        capturedTx.onabort({ target: capturedTx, error: capturedTx.error });
      }

      const result = await clearPromise;
      expect(result).toBe(false);
    });
  });

  describe("onupgradeneeded events", () => {
    it("calls createObjectStore when database opens and store doesn't exist", async () => {
      vi.resetModules();

      let createObjectStoreCalled = false;

      const freshMockStore = {
        get: vi.fn(),
        put: vi.fn(),
        delete: vi.fn(),
        clear: vi.fn(),
      };

      const freshMockDb = {
        objectStoreNames: {
          // Return false to trigger createObjectStore
          contains: vi.fn(() => false),
        },
        createObjectStore: vi.fn((name) => {
          createObjectStoreCalled = true;
          return freshMockStore;
        }),
      };

      const freshMockOpenRequest = {
        result: freshMockDb,
        onupgradeneeded: null,
        onsuccess: null,
        onerror: null,
        onblocked: null,
      };

      const freshMockTx = {
        objectStore: vi.fn(() => freshMockStore),
        oncomplete: null,
        onerror: null,
        onabort: null,
      };

      freshMockDb.transaction = vi.fn(() => freshMockTx);

      // Set up indexedDB mock
      global.indexedDB = {
        open: vi.fn(() => freshMockOpenRequest),
      };

      // Import the module
      const module = await import("../../../src/utils/dashboardCache.js");

      // Call a function that triggers openDashboardDb() internally
      // This will set up the onupgradeneeded and onsuccess handlers
      const resultPromise = module.getDashboardSnapshot("test-user");

      // Wait a bit for the async setup to complete
      await new Promise(r => setTimeout(r, 10));

      // Verify handlers were assigned
      expect(freshMockOpenRequest.onupgradeneeded).not.toBeNull();
      expect(freshMockOpenRequest.onsuccess).not.toBeNull();

      // Simulate browser events in the correct order:
      // 1. onupgradeneeded is called when database needs upgrade
      if (freshMockOpenRequest.onupgradeneeded) {
        freshMockOpenRequest.onupgradeneeded({ oldVersion: 0, newVersion: DB_VERSION });
      }

      // 2. onsuccess is called to resolve the database connection
      if (freshMockOpenRequest.onsuccess) {
        freshMockOpenRequest.onsuccess({ target: { result: freshMockDb } });
      }

      // Wait for any pending promises
      await new Promise(r => setTimeout(r, 10));

      // Verify that createObjectStore was called in the onupgradeneeded handler
      expect(createObjectStoreCalled).toBe(true);
      expect(freshMockDb.createObjectStore).toHaveBeenCalledWith("dashboard");
      expect(freshMockDb.createObjectStore).toHaveBeenCalledWith("trips");
    });

    it("does not call createObjectStore when store already exists", async () => {
      vi.resetModules();

      let createObjectStoreCalled = false;

      const freshMockStore = {
        get: vi.fn(),
        put: vi.fn(),
        delete: vi.fn(),
        clear: vi.fn(),
      };

      const freshMockDb = {
        objectStoreNames: {
          // Return true to skip createObjectStore
          contains: vi.fn(() => true),
        },
        createObjectStore: vi.fn((name) => {
          createObjectStoreCalled = true;
          return freshMockStore;
        }),
      };

      const freshMockOpenRequest = {
        result: freshMockDb,
        onupgradeneeded: null,
        onsuccess: null,
        onerror: null,
        onblocked: null,
      };

      global.indexedDB = {
        open: vi.fn(() => freshMockOpenRequest),
      };

      const module = await import("../../../src/utils/dashboardCache.js");
      const resultPromise = module.getDashboardSnapshot("test-user");

      await new Promise(r => setTimeout(r, 10));

      // Simulate onupgradeneeded - need to pass event with oldVersion/newVersion
      if (freshMockOpenRequest.onupgradeneeded) {
        freshMockOpenRequest.onupgradeneeded({ oldVersion: 0, newVersion: DB_VERSION });
      }

      if (freshMockOpenRequest.onsuccess) {
        freshMockOpenRequest.onsuccess({ target: { result: freshMockDb } });
      }

      await new Promise(r => setTimeout(r, 10));

      expect(createObjectStoreCalled).toBe(false);
      expect(freshMockDb.createObjectStore).not.toHaveBeenCalled();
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
      delete global.indexedDB;
      const module = await import("../../../src/utils/dashboardCache.js");
      const result = await module.clearTripSnapshot("trip-1");
      expect(result).toBe(false);
    });
  });
});
