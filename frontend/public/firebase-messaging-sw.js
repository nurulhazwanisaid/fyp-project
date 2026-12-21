importScripts('https://www.gstatic.com/firebasejs/10.7.1/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.7.1/firebase-messaging-compat.js');

const firebaseConfig = {
  apiKey: "AIzaSyCcmp0e73CwKdfOu36EL983rGa78p8RCAY",
  authDomain: "public-wifi-security-scanner.firebaseapp.com",
  projectId: "public-wifi-security-scanner",
  storageBucket: "public-wifi-security-scanner.appspot.com",
  messagingSenderId: "301162335611",
  appId: "1:301162335611:web:b5e8ea074ef69507d581de"
};

firebase.initializeApp(firebaseConfig);
const messaging = firebase.messaging();

// Handle Background messages from FCM
messaging.onBackgroundMessage((payload) => {
  const title = payload.notification?.title || "Security Alert";
  const options = {
    body: payload.notification?.body || "New security event detected.",
    icon: '/logo192.png'
  };
  self.registration.showNotification(title, options);
});

// Handle Manual Push (Fixes the empty data/nothing happens issue)
self.addEventListener('push', (event) => {
  let data = {};
  
  if (event.data) {
    try {
      data = event.data.json();
    } catch (e) {
      data = { title: "Alert", body: event.data.text() };
    }
  }

  const title = data.title || data.notification?.title || "System Alert";
  const options = {
    body: data.body || data.notification?.body || "Device notification received.",
    icon: '/logo192.png',
    badge: '/logo192.png'
  };

  event.waitUntil(self.registration.showNotification(title, options));
});