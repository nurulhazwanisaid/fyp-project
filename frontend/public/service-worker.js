/* eslint-env serviceworker */
/* global self */

// Simple service worker for caching static assets
const CACHE_NAME = "pwa-cache-v1";
const urlsToCache = ["/", "/index.html"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(urlsToCache))
  );
});

self.addEventListener("fetch", (event) => {         // error here: duplicate fetch event listener
  if (event.request.url.includes(":5000")) {
    return; // Bypass caching for API requests
  }
  event.respondWith(
    caches.match(event.request).then((response) => {
      return response || fetch(event.request);
    })
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME) {
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
});

// const urlsToCache = ["/", "/index.html", "/offline.html"];

// self.addEventListener("fetch", (event) => {               // error here: duplicate fetch event listener
//   event.respondWith(
//     caches.match(event.request).then((response) => {
//       return response || fetch(event.request).catch(() => caches.match("/offline.html"));
//     })
//   );
// });

// // notification push event test
// self.addEventListener("push", (event) => {
//     const data = event.data.text();
//     event.waitUntil(
//         self.registration.showNotification("New Alert", {
//             body: data,
//             // icon: "/icon.png"
//         })
//     );
// });

// Push event handler for threat notifications
self.addEventListener('push', function(event) {
  let payload = {};
  try {
    payload = event.data.json();
  } catch (e) {
    payload = { title: "PWSS", body: "Threat detected" };
  }

  const title = payload.title || "PWSS Alert";
  const options = {
    body: payload.body || "",
    data: payload.data || {},
    actions: [
      { action: "disconnect", title: "Disconnect Now" }
    ]
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

// self.addEventListener('notificationclick', function(event) {
//   event.notification.close();
//   if (event.action === 'disconnect') {
//     // call server endpoint to disconnect. fetch must be allowed by CORS on server.
//     fetch('/api/disconnect', { method: 'POST' });
//   } else {
//     event.waitUntil(clients.openWindow('/'));
//   }
// });

