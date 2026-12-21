import React from 'react'
import { subscribeToNotifications } from "../Notification";

export default function Noti() {
  
  return (
    <div>
        <h2>Enable Alerts</h2>
        <button onClick={async () => {
        const p = await Notification.requestPermission();
        alert("Permission: " + p);
        }}>
        Request Permission
        </button>
    </div>
  )
}

