const subscribeBtn = document.getElementById("subscribeBtn");
const testNotifyBtn = document.getElementById("testNotify");

async function getPublicKey() {
    const res = await fetch("http://127.0.0.1:5000/vapid_public_key");
    return await res.text();
}

async function subscribe() {
    const publicKey = await getPublicKey();
    const registration = await navigator.serviceWorker.register("/service-worker.js");

    const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(publicKey)
    });

    await fetch("http://127.0.0.1:5000/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(subscription)
    });

    alert("Notifications enabled!");
}

subscribeBtn.onclick = subscribe;

testNotifyBtn.onclick = async () => {
    await fetch("http://127.0.0.1:5000/notify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: "Hello Wani! This is a test push." })
    });
};

// helper
function urlBase64ToUint8Array(base64String) {
    const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
    const base64 = (base64String + padding).replace(/\-/g, "+").replace(/_/g, "/");
    const rawData = window.atob(base64);
    const output = new Uint8Array(rawData.length);
    for (let i = 0; i < rawData.length; ++i) {
        output[i] = rawData.charCodeAt(i);
    }
    return output;
}

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('/service-worker.js')
    .then(reg => console.log("SW registered:", reg))
    .catch(err => console.log("SW registration failed:", err));
}
