/* eslint-disable no-undef */
const SHELL_CACHE = "fairfare-shell-v4";
const ASSET_CACHE = "fairfare-assets-v4";

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE).then(async (cache) => {
      await Promise.all(
        ["/", "/index.html", "/manifest.json"].map((path) =>
          cache.add(path).catch(() => undefined)
        )
      );
    })
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    Promise.all([
      caches.keys().then((keys) =>
        Promise.all(
          keys
            .filter(
              (key) =>
                key.startsWith("fairfare-") &&
                key !== SHELL_CACHE &&
                key !== ASSET_CACHE
            )
            .map((key) => caches.delete(key))
        )
      ),
      clients.claim(),
    ])
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") {
    // Web Share Target: Android POSTs the shared payload here. The app is an
    // SPA (no backend route for /share-target), so the SW owns this request.
    // It must never be answered with the navigation HTML fallback — that would
    // discard the uploaded file. Read it, stash it in IndexedDB, then hand the
    // browser the normal navigation response so the SPA boots and consumes it.
    const requestUrl = new URL(request.url);
    if (
      request.method === "POST" &&
      requestUrl.origin === self.location.origin &&
      requestUrl.pathname === "/share-target"
    ) {
      event.respondWith(handleShareTargetPost(request));
    }
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then(async (response) => {
          if (response.ok) {
            const cache = await caches.open(SHELL_CACHE);
            await cache.put(request, response.clone());
            await cache.put("/index.html", response.clone());
          }
          return response;
        })
        .catch(async () => {
          const exact = await caches.match(request, { ignoreSearch: true });
          const fallback = await caches.match("/index.html");
          return (
            exact ||
            fallback ||
            new Response("FairFare is unavailable offline.", {
              status: 503,
              headers: { "Content-Type": "text/plain" },
            })
          );
        })
    );
    return;
  }

  const requestUrl = new URL(request.url);
  if (requestUrl.origin !== self.location.origin) return;

  // Never cache Vite dev server modules or manifest.json with Cache-First
  if (
    requestUrl.pathname.startsWith("/src/") ||
    requestUrl.pathname.startsWith("/@") ||
    requestUrl.pathname.startsWith("/node_modules/") ||
    requestUrl.pathname === "/manifest.json"
  ) {
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request).then(async (response) => {
        if (response.ok) {
          const cache = await caches.open(ASSET_CACHE);
          await cache.put(request, response.clone());
        }
        return response;
      });
    })
  );
});

// --- Web Share Target (Android native share menu) ---
// The manifest points its share_target action at /share-target (POST,
// multipart/form-data, image field "images"). When a user shares an image
// into FairFare, Android makes this POST *as a navigation request*. This SPA
// has no server route for it, so the service worker owns it end to end:
// read the file, stash it in IndexedDB (survives the navigation + any login
// redirect), then return the ordinary navigation response so the app boots
// and the dashboard picks the image up.
//
// IndexedDB is used rather than CacheStorage because it can hold the raw
// file bytes, and it stays with the app after the share navigation completes.

const SHARE_TARGET_DB = "fairfare-share-target";
const SHARE_TARGET_STORE = "images";

function openShareTargetDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(SHARE_TARGET_DB, 1);
    req.onupgradeneeded = () => {
      req.result.createObjectStore(SHARE_TARGET_STORE, { keyPath: "id" });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

// Extract the first image from the incoming multipart form.
// Android always lists the shared files under the manifest's field name
// ("images"); tolerate a bare top-level file key as a fallback.
function extractSharedImage(form) {
  const candidates =
    form.getAll("images").concat(form.getAll("file")).filter(Boolean);
  if (candidates.length === 0) return null;

  let image = candidates.find((f) => f.type && String(f.type).startsWith("image/"));
  if (!image) {
    const head = (candidates[0].name || "").toLowerCase();
    image = /\.(jpe?g|png|webp|heic|heif|bmp|gif)$/.test(head) ? candidates[0] : null;
  }
  return image || null;
}

async function handleShareTargetPost(request) {
  try {
    const form = await request.formData();
    const file = extractSharedImage(form);
    if (file) {
      const id = "shared-" + Date.now() + "-" + Math.random().toString(36).slice(2, 8);
      const blob = file instanceof Blob ? file : new Blob([file]);
      await openShareTargetDB().then(
        (db) =>
          new Promise((resolve, reject) => {
            const tx = db.transaction(SHARE_TARGET_STORE, "readwrite");
            tx.objectStore(SHARE_TARGET_STORE).put({
              id,
              blob,
              type: file.type || "application/octet-stream",
              name: file.name || "shared-image",
              receivedAt: Date.now(),
            });
            tx.oncomplete = () => resolve();
            tx.onerror = () => reject(tx.error);
          })
      );
    }
  } catch (error) {
    // Stashing failed (or no image was shared). Never discard silently: the
    // app still boots via the navigation response below and will show its
    // own "no shared screenshot found / storage failed" state.
    console.warn("Share target: could not persist incoming file", error);
  }

  // Stash succeeded. The shared text/url (if any) is intentionally ignored —
  // only the image matters to the expense workflow, so nothing else is kept.

  // Always answer with the real navigation, exactly as the browser would for
  // any SPA route: network first, then the cached shell fallback.
  // (Only the shared shell entry is re-cached; cache.put() forbids POST requests.)
  return fetch(request)
    .then(async (response) => {
      if (response.ok) {
        const cache = await caches.open(SHELL_CACHE);
        await cache.put("/index.html", response.clone()).catch(() => undefined);
      }
      return response;
    })
    .catch(async () => {
      const exact = await caches.match(request, { ignoreSearch: true });
      const fallback = await caches.match("/index.html");
      return (
        exact ||
        fallback ||
        new Response("FairFare is unavailable offline.", {
          status: 503,
          headers: { "Content-Type": "text/plain" },
        })
      );
    });
}

// Firebase scripts
importScripts(
  "https://www.gstatic.com/firebasejs/12.1.0/firebase-app-compat.js"
);
importScripts(
  "https://www.gstatic.com/firebasejs/12.1.0/firebase-messaging-compat.js"
);

const firebaseConfig = {
  apiKey: "AIzaSyBn0KxR0mKhKn2Xffjjf4FYtUg1aVb8WZ0",
  authDomain: "fairfare-d765b.firebaseapp.com",
  projectId: "fairfare-d765b",
  storageBucket: "fairfare-d765b.firebasestorage.app",
  messagingSenderId: "644741718814",
  appId: "1:644741718814:web:3080bf2e604500f64edf0f",
  measurementId: "G-QXY6QD2GNN",
};

firebase.initializeApp(firebaseConfig);
const messaging = firebase.messaging();

// Background notifications
messaging.onBackgroundMessage((payload) => {
  // console.log("Background message:", payload);
  // self.registration.showNotification(payload.notification.title, {
  //   body: payload.notification.body,
  //   // icon: "/icon.png", // optional
  // });

  const notificationTitle = payload.data.title;
  const notificationOptions = {
    body: payload.data.body,
    icon: "./newIconV3-512x512.png", // 👈 your app’s icon here
    // badge: payload.data.badge || "/badge-icon.png", // optional
    data: { url: payload.data.url || "https://fairfare-beta.vercel.app" }, // 👈 fallback
  };

  self.registration.showNotification(notificationTitle, notificationOptions);
});

// Handle notification click
self.addEventListener("notificationclick", function (event) {
  event.notification.close();

  // Open FairFare app or focus if already open
  event.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if (client.url === event.notification.data.url && "focus" in client) {
          return client.focus();
        }
      }
      if (clients.openWindow) {
        return clients.openWindow(event.notification.data.url);
      }
    })
  );
});
