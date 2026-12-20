// App-side counterpart of the service worker's Web Share Target stash.

const DB_NAME = "fairfare-share-target";
const STORE = "images";

function openDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(STORE)) {
        req.result.createObjectStore(STORE, { keyPath: "id" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function run(txMode, fn) {
  return openDB().then(
    (db) =>
      new Promise((resolve, reject) => {
        const tx = db.transaction(STORE, txMode);
        const result = fn(tx.objectStore(STORE));
        tx.oncomplete = () => resolve(result);
        tx.onerror = () => reject(tx.error);
      })
  );
}

// Returns the most recently shared image as { file, type, name }, or null.
// A File is built from the stashed Blob so the popup's existing
// handleFileChange-equivalent path (File object) works unchanged.
export async function getPendingSharedImage() {
  if (typeof indexedDB === "undefined") return null;
  return run("readonly", (store) => {
    const cursorReq = store.openCursor(null, "prev");
    return new Promise((resolve) => {
      cursorReq.onsuccess = () => {
        const cursor = cursorReq.result;
        if (cursor) {
          const record = cursor.value;
          const result = {
            id: record.id,
            file: new File([record.blob], record.name || "shared-image", {
              type: record.type || "application/octet-stream",
            }),
          };
          resolve(result);
        } else {
          resolve(null);
        }
      };
    });
  });
}

// Clears the whole pending-image store. Called after the image is consumed
// (or discarded), so a second share never re-processes a stale screenshot.
export async function clearPendingSharedImage() {
  if (typeof indexedDB === "undefined") return Promise.resolve();
  return run("readwrite", (store) => {
    const req = store.clear();
    req.onsuccess = () => true;
    return true;
  });
}
