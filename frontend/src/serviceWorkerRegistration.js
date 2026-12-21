// This optional code enables your app to work offline and load faster.
// It also means that your app will load faster on subsequent visits.

// Fetch the VAPID public key from the backend
// const res = await fetch("/vapid_public_key"); // error here "await" can't be used at top level
// const publicKey = await res.text();           // the app will crash silently

const isLocalhost = Boolean(
  window.location.hostname === 'localhost' ||
    window.location.hostname === '[::1]' ||
    window.location.hostname.match(
      /^127(?:\.(?:25[0-5]|2[0-4]\d|[01]?\d?\d)){3}$/
    )
);

export function register(config) {
  if ('serviceWorker' in navigator) {
    const publicUrl = new URL(process.env.PUBLIC_URL, window.location.href);
    if (publicUrl.origin !== window.location.origin) {
      return;
    }

    window.addEventListener('load', () => {
      const swUrl = `${process.env.PUBLIC_URL}/service-worker.js`;

      if (isLocalhost) {
        checkValidServiceWorker(swUrl, config);
      } else {
        registerValidSW(swUrl, config);
      }
    });
  }
}

function registerValidSW(swUrl, config) {
  navigator.serviceWorker
    .register(swUrl)
    .then(registration => {
      if (registration.waiting) {
        registration.waiting.postMessage({ type: 'SKIP_WAITING' });
      }
    })
    .catch(error => {
      console.error('Error during service worker registration:', error);
    });
}

function checkValidServiceWorker(swUrl, config) {
  fetch(swUrl)
    .then(response => {
      if (
        response.status === 404 ||
        response.headers.get('content-type').indexOf('javascript') === -1
      ) {
        navigator.serviceWorker.ready.then(registration => {
          registration.unregister();
        });
      } else {
        registerValidSW(swUrl, config);
      }
    })
    .catch(() => {
      console.log('No internet connection found. App is running in offline mode.');
    });
}

// export function unregister() {
//   if ('serviceWorker' in navigator) {
//     navigator.serviceWorker.ready
//       .then(registration => {
//         registration.unregister();
//       })
//       .catch(error => {
//         console.error(error.message);
//       });
//   }
// }

// async function getPublicKey() {
//     const res = await fetch("http://127.0.0.1:5000/vapid_public_key");
//     return await res.text();
// }

// async function subscribe() {
//     const publicKey = await getPublicKey();
//     const registration = await navigator.serviceWorker.register("/service-worker.js");

//     const subscription = await registration.pushManager.subscribe({
//         userVisibleOnly: true,
//         applicationServerKey: urlBase64ToUint8Array(publicKey)
//     });

//     await fetch("http://127.0.0.1:5000/subscribe", {
//         method: "POST",
//         headers: { "Content-Type": "application/json" },
//         body: JSON.stringify(subscription)
//     });

//     alert("Notifications enabled!");
// }

// subscribeBtn.onclick = subscribe;

// testNotifyBtn.onclick = async () => {
//     await fetch("http://127.0.0.1:5000/notify", {
//         method: "POST",
//         headers: { "Content-Type": "application/json" },
//         body: JSON.stringify({ message: "Hello Wani! This is a test push." })
//     });
// };

// // helper
// function urlBase64ToUint8Array(base64String) {
//     const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
//     const base64 = (base64String + padding).replace(/\-/g, "+").replace(/_/g, "/");
//     const rawData = window.atob(base64);
//     const output = new Uint8Array(rawData.length);
//     for (let i = 0; i < rawData.length; ++i) {
//         output[i] = rawData.charCodeAt(i);
//     }
//     return output;
// }

// if ('serviceWorker' in navigator) {
//   navigator.serviceWorker.register('/service-worker.js')
//     .then(reg => console.log("SW registered:", reg))
//     .catch(err => console.log("SW registration failed:", err));
// }
