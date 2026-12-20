// Unit tests for sharedScreenshot utility functions
import { describe, it, expect, beforeEach, afterEach, vi, beforeAll, afterAll } from "vitest";

const DB_NAME = "fairfare-share-target";
const STORE = "images";

describe("sharedScreenshot - IndexedDB operations", () => {
  beforeAll(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterAll(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.resetModules();
    delete global.indexedDB;
  });

  describe("getPendingSharedImage", () => {
    it("returns null when indexedDB is not available", async () => {
      delete global.indexedDB;

      const module = await import("../../../src/utils/sharedScreenshot.js");
      const result = await module.getPendingSharedImage();
      expect(result).toBeNull();
    });

    it("returns null when no records exist (cursor.value is null)", async () => {
      global.indexedDB = {
        open: () => {
          const req = {
            result: {
              objectStoreNames: { contains: () => true },
              transaction: () => {},
              createObjectStore: () => {},
            },
            onupgradeneeded: () => {},
            onsuccess: () => {},
            onerror: () => {},
            onblocked: () => {},
          };

          // Override transaction to return a proper mock transaction
          req.result.transaction = (storeName, mode) => {
            const tx = {
              objectStore: () => ({
                openCursor: () => {
                  const cursorReq = { result: null, onsuccess: null };
                  queueMicrotask(() => {
                    cursorReq.result = null; // cursor.value will be null
                    cursorReq.onsuccess({ target: cursorReq });
                  });
                  return cursorReq;
                },
              }),
              oncomplete: () => {},
              onerror: null,
            };
            queueMicrotask(() => tx.oncomplete());
            return tx;
          };

          queueMicrotask(() => req.onsuccess());
          return req;
        },
      };

      const module = await import("../../../src/utils/sharedScreenshot.js");
      const result = await module.getPendingSharedImage();
      expect(result).toBeNull();
    });

    it("returns the most recent shared image with file", async () => {
      const mockBlob = new Blob(["test content"], { type: "image/png" });
      const mockRecord = {
        id: "img-123",
        name: "shared-image.png",
        type: "image/png",
        blob: mockBlob,
      };

      global.indexedDB = {
        open: () => {
          const req = {
            result: {},
            onupgradeneeded: () => {},
            onsuccess: () => {},
            onerror: () => {},
            onblocked: () => {},
          };

          req.result.objectStoreNames = { contains: () => true };
          req.result.createObjectStore = () => mockStore;

          // Override transaction to return a proper mock transaction
          req.result.transaction = (storeName, mode) => {
            const tx = {
              objectStore: () => mockStore,
              oncomplete: () => {},
              onerror: null,
            };
            queueMicrotask(() => tx.oncomplete());
            return tx;
          };

          queueMicrotask(() => req.onsuccess());
          return req;
        },
      };

      const mockStore = {
        openCursor: () => {
          const cursorReq = { result: null, onsuccess: null };
          queueMicrotask(() => {
            cursorReq.result = { value: mockRecord, continue: () => {} };
            cursorReq.onsuccess({ target: cursorReq });
          });
          return cursorReq;
        },
      };

      const module = await import("../../../src/utils/sharedScreenshot.js");
      const result = await module.getPendingSharedImage();

      expect(result).toBeDefined();
      expect(result.id).toBe("img-123");
      expect(result.file).toBeInstanceOf(File);
      expect(result.file.name).toBe("shared-image.png");
      expect(result.file.type).toBe("image/png");
    });

    it("handles records with missing optional name and type", async () => {
      const mockBlob = new Blob(["test"], { type: "image/png" });
      const mockRecord = {
        id: "img-456",
        blob: mockBlob,
      };

      global.indexedDB = {
        open: () => {
          const req = {
            result: {},
            onupgradeneeded: () => {},
            onsuccess: () => {},
            onerror: () => {},
            onblocked: () => {},
          };

          req.result.objectStoreNames = { contains: () => true };
          req.result.createObjectStore = () => mockStore;

          req.result.transaction = (storeName, mode) => {
            const tx = {
              objectStore: () => mockStore,
              oncomplete: () => {},
              onerror: null,
            };
            queueMicrotask(() => tx.oncomplete());
            return tx;
          };

          queueMicrotask(() => req.onsuccess());
          return req;
        },
      };

      const mockStore = {
        openCursor: () => {
          const cursorReq = { result: null, onsuccess: null };
          queueMicrotask(() => {
            cursorReq.result = { value: mockRecord, continue: () => {} };
            cursorReq.onsuccess({ target: cursorReq });
          });
          return cursorReq;
        },
      };

      const module = await import("../../../src/utils/sharedScreenshot.js");
      const result = await module.getPendingSharedImage();

      expect(result).toBeDefined();
      expect(result.id).toBe("img-456");
      expect(result.file.name).toBe("shared-image");
      expect(result.file.type).toBe("application/octet-stream");
    });

    it("returns the file with correct blob content", async () => {
      const testContent = "test blob content";
      const contentBlob = new Blob([testContent], { type: "image/png" });
      const mockRecord = {
        id: "img-content",
        name: "test-file.png",
        type: "image/png",  // Added type field
        blob: contentBlob,
      };

      global.indexedDB = {
        open: () => {
          const req = {
            result: {},
            onupgradeneeded: () => {},
            onsuccess: () => {},
            onerror: () => {},
            onblocked: () => {},
          };

          req.result.objectStoreNames = { contains: () => true };
          req.result.createObjectStore = () => mockStore;

          req.result.transaction = (storeName, mode) => {
            const tx = {
              objectStore: () => mockStore,
              oncomplete: () => {},
              onerror: null,
            };
            queueMicrotask(() => tx.oncomplete());
            return tx;
          };

          queueMicrotask(() => req.onsuccess());
          return req;
        },
      };

      const mockStore = {
        openCursor: () => {
          const cursorReq = { result: null, onsuccess: null };
          queueMicrotask(() => {
            cursorReq.result = { value: mockRecord, continue: () => {} };
            cursorReq.onsuccess({ target: cursorReq });
          });
          return cursorReq;
        },
      };

      const module = await import("../../../src/utils/sharedScreenshot.js");
      const result = await module.getPendingSharedImage();

      expect(result).toBeDefined();
      expect(result.file).toBeInstanceOf(File);
      expect(result.file.size).toBe(contentBlob.size);
      expect(result.file.type).toBe("image/png");
    });
  });

  describe("clearPendingSharedImage", () => {
    it("returns undefined when indexedDB is unavailable", async () => {
      delete global.indexedDB;

      const module = await import("../../../src/utils/sharedScreenshot.js");
      const result = await module.clearPendingSharedImage();
      expect(result).toBeUndefined();
    });

    it("clears the store on success", async () => {
      const mockStore = {
        clear: () => {
          const req = { result: undefined, onsuccess: null };
          queueMicrotask(() => {
            req.onsuccess({ target: req });
          });
          return req;
        },
      };

      global.indexedDB = {
        open: () => {
          const req = {
            result: {},
            onupgradeneeded: () => {},
            onsuccess: () => {},
            onerror: () => {},
            onblocked: () => {},
          };

          req.result.objectStoreNames = { contains: () => true };
          req.result.createObjectStore = () => mockStore;

          req.result.transaction = (storeName, mode) => {
            const tx = {
              objectStore: () => mockStore,
              oncomplete: () => {},
              onerror: null,
            };
            queueMicrotask(() => tx.oncomplete());
            return tx;
          };

          queueMicrotask(() => req.onsuccess());
          return req;
        },
      };

      const module = await import("../../../src/utils/sharedScreenshot.js");
      const result = await module.clearPendingSharedImage();

      // The function returns true (the return value of the run callback)
      expect(result).toBe(true);
    });
  });

  describe("error handling", () => {
    it("handles IndexedDB database error in getPendingSharedImage", async () => {
      global.indexedDB = {
        open: () => {
          const req = {
            error: new Error("Database error"),
            onerror: () => {},
            onsuccess: () => {},
          };
          queueMicrotask(() => {
            req.onerror({ target: { error: new Error("Database error") } });
          });
          return req;
        },
      };

      const module = await import("../../../src/utils/sharedScreenshot.js");
      await expect(module.getPendingSharedImage()).rejects.toThrow("Database error");
    });

    it("handles transaction error in getPendingSharedImage", async () => {
      global.indexedDB = {
        open: () => {
          const req = {
            result: {},
            onupgradeneeded: () => {},
            onsuccess: () => {},
            onerror: () => {},
            onblocked: () => {},
          };

          req.result.objectStoreNames = { contains: () => true };
          req.result.createObjectStore = () => ({
            openCursor: () => {
              const cursorReq = { result: null, onsuccess: null };
              queueMicrotask(() => {
                const tx = { objectStore: () => {}, oncomplete: null, onerror: null };
                tx.onerror({ target: tx });
              });
              return cursorReq;
            },
          });

          req.result.transaction = () => {
            throw new Error("Transaction failed");
          };

          queueMicrotask(() => req.onsuccess());
          return req;
        },
      };

      const module = await import("../../../src/utils/sharedScreenshot.js");
      await expect(module.getPendingSharedImage()).rejects.toThrow();
    });

    it("handles transaction error in clearPendingSharedImage", async () => {
      global.indexedDB = {
        open: () => {
          const req = {
            result: {},
            onupgradeneeded: () => {},
            onsuccess: () => {},
            onerror: () => {},
            onblocked: () => {},
          };

          req.result.objectStoreNames = { contains: () => true };
          req.result.createObjectStore = () => ({
            clear: () => {
              const clearReq = { result: undefined, onsuccess: null };
              queueMicrotask(() => {
                clearReq.onsuccess({ target: clearReq });
              });
              return clearReq;
            },
          });

          req.result.transaction = () => {
            const tx = {
              objectStore: () => ({
                clear: () => {
                  const clearReq = { result: undefined, onsuccess: null };
                  queueMicrotask(() => {
                    clearReq.onsuccess({ target: clearReq });
                    // Trigger tx.onerror to cause rejection
                    tx.onerror({ target: tx });
                  });
                  return clearReq;
                },
              }),
              oncomplete: null,
              onerror: null,
            };
            // Don't call oncomplete, call onerror instead
            queueMicrotask(() => tx.onerror({ target: tx }));
            return tx;
          };

          queueMicrotask(() => req.onsuccess());
          return req;
        },
      };

      const module = await import("../../../src/utils/sharedScreenshot.js");
      await expect(module.clearPendingSharedImage()).rejects.toThrow();
    });
  });

  describe("onupgradeneeded events", () => {
    it("creates object store when it does not exist", async () => {
      let createObjectStoreCalled = false;

      global.indexedDB = {
        open: () => {
          const req = {
            result: {
              objectStoreNames: { contains: vi.fn(() => false) },
              createObjectStore: vi.fn((name, options) => {
                createObjectStoreCalled = true;
                return {};
              }),
            },
            onupgradeneeded: null,
            onsuccess: null,
            onerror: null,
            onblocked: null,
          };

          // Set up handlers after module import assigns them
          queueMicrotask(() => {
            if (req.onupgradeneeded) {
              const event = { target: { result: req.result } };
              req.onupgradeneeded(event);
            }
            if (req.onsuccess) {
              req.onsuccess({ target: req });
            }
          });

          return req;
        },
      };

      const module = await import("../../../src/utils/sharedScreenshot.js");

      // Trigger getPendingSharedImage to ensure openDB is called
      try {
        await module.getPendingSharedImage();
      } catch (e) {
        // Expected due to mock limitations
      }

      await new Promise(r => setTimeout(r, 10));
      expect(createObjectStoreCalled).toBe(true);
    });

    it("skips object store creation when store already exists", async () => {
      let createObjectStoreCalled = false;
      let capturedReq = null;

      global.indexedDB = {
        open: () => {
          const req = {
            result: {
              objectStoreNames: { contains: vi.fn(() => true) },
              createObjectStore: vi.fn(() => {
                createObjectStoreCalled = true;
                return {};
              }),
            },
            onupgradeneeded: null,
            onsuccess: null,
            onerror: null,
            onblocked: null,
          };

          capturedReq = req;

          queueMicrotask(() => {
            // Trigger onupgradeneeded first to test the else branch
            if (req.onupgradeneeded) {
              req.onupgradeneeded({ target: { result: req.result } });
            }
            if (req.onsuccess) {
              req.onsuccess({ target: req });
            }
          });

          return req;
        },
      };

      const module = await import("../../../src/utils/sharedScreenshot.js");

      try {
        await module.getPendingSharedImage();
      } catch (e) {
        // Expected due to mock limitations
      }

      await new Promise(r => setTimeout(r, 10));
      expect(createObjectStoreCalled).toBe(false);
    });
  });
});