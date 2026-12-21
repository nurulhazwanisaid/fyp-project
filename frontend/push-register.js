if ('service-worker' in navigator && 'PushManager' in window) {
  const enableBtn = document.getElementById("enable");
  enableBtn.onclick = async () => {
    try {
      const reg = await navigator.service-worker.register('/sw.js');
      console.log("SW registered:", reg);

      const permission = await Notification.requestPermission();
      if (permission !== 'granted') {
        alert("Please allow notifications.");
        return;
      }

      // VAPID public key — paste the value you generated earlier
      const VAPID_PUBLIC_KEY = "MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAEX/vNeSq79Lg4kDQ5eB2/v5eVjJoZmvVgeWq+l5sphEotWohvCC9OsNdUfPSkZU7RIwV/7JXNDRzBeKnVJ7BW2A";

      // convert base64 public key to Uint8Array
      function urlBase64ToUint8Array(base64String) {
        const padding = '='.repeat((4 - base64String.length % 4) % 4);
        const base64 = (base64String + padding).replace(/\-/g, '+').replace(/_/g, '/');
        const rawData = window.atob(base64);
        const outputArray = new Uint8Array(rawData.length);
        for (let i = 0; i < rawData.length; ++i) {
          outputArray[i] = rawData.charCodeAt(i);
        }
        return outputArray;
      }

      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY)
      });

      // Save subscription to Firestore
      const uid = "USER123"; // replace with authenticated user's uid
      await firebase.firestore().collection("users").doc(uid)
        .collection("subscriptions").doc("webpush").set({
          subscription: JSON.stringify(sub.toJSON())
        });

      alert("Push subscription saved.");
    } catch (err) {
      console.error("Error enabling push:", err);
      alert("Error: see console.");
    }
  };
}
