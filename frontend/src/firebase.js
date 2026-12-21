import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getMessaging } from "firebase/messaging";
import { initializeFirestore } from "firebase/firestore"; // Using initialize instead of get

// web app's Firebase configuration
const firebaseConfig = {
  apiKey: "here is api key",
  authDomain: "public-wifi-security-scanner.firebaseapp.com",
  projectId: "public-wifi-security-scanner",
  storageBucket: "public-wifi-security-scanner.appspot.com",
  messagingSenderId: "here is messaging sender id",
  appId: "here is app id",
};

// Initialize Firebase App
const app = initializeApp(firebaseConfig);

// Initialize Auth
export const auth = getAuth(app);
// Initialize Messaging
export const messaging = getMessaging(app);

// Initialize Firestore with the fix for "400 Bad Request" and Stream Errors
export const db = initializeFirestore(app, {
  experimentalForceLongPolling: true, // Fixes connection issues on many local networks
});



export default app;