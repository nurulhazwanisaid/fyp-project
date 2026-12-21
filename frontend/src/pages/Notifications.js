import { getMessaging, getToken, onMessage } from "firebase/messaging";
import { db } from "./firebase"; 
import { doc, updateDoc } from "firebase/firestore";

const messaging = getMessaging();

export const requestNotificationPermission = async (userId) => {
  try {
    // Ask the browser for permission
    const permission = await Notification.requestPermission();
    
    if (permission === "granted") {
      // Get the unique token for THIS device
      const token = await getToken(messaging, {
        vapidKey: "BGuKW2MmI-MjIgzFf_X7Y35yc-jJAhRIRUY3-oHzU07acOH-FvSVQBCylJA0SzSmzMKxUHZ1VbDOOfTt_DziJsk"
      });

      if (token) {
        //  Save it to Firestore so  Python script can find it
        const userRef = doc(db, "users", userId);
        await updateDoc(userRef, { fcmToken: token });
        console.log("FCM Token saved to Firestore:", token);
      }
    } else {
      console.warn("Permission not granted for notifications");
    }
  } catch (error) {
    console.error("Notification setup error:", error);
  }
};

// Listen for messages while the app is open (Foreground)
export const onMessageListener = () =>
  new Promise((resolve) => {
    onMessage(messaging, (payload) => {
      console.log("Foreground message received:", payload);
      resolve(payload);
    });
  });