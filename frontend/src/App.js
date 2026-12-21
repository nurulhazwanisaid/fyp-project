import { useEffect, useState } from "react";
import { AuthContextProvider, UserAuth } from "./context/AuthContext";
import { Routes, Route } from "react-router-dom";
import { requestNotificationPermission, onMessageListener } from './pages/Notifications';
import API_URL from "./config";
import Home from "./pages/Home";
import Login from "./pages/Login";
import Account from "./pages/Account";
import Protected from "./component/Protected";
import Signup from "./pages/Signup";
import Scanner from "./pages/Scanner";
import Logs from "./pages/Logs";
import VerifiedWifi from "./pages/VerifiedWifi";
import Settings from "./pages/Settings"
import Blocker from "./pages/Blocker";
import PrivateLayout from "./layouts/PrivateLayout";
import PublicLayout from "./layouts/PublicLayout";
import PrivateLayoutAdmin from "./layouts/PrivateLayoutAdmin";
import ProtectedAdmin from "./layouts/ProtectedAdmin";
import ThreatLogs from "./pages/ThreatLogs";
import Admin_Login from "./pages/admin/Admin_Login";
import Admin_Signup from "./pages/admin/Admin_Signup";
import Admin_Account from "./pages/admin/Admin_Account";
import Admin_Home from "./pages/admin/Admin_Home";
import ManageWifi from "./pages/admin/ManageWifi";
import ThreatAnalysis from "./pages/admin/ThreatAnalysis";
import SystemLogs from "./pages/admin/SystemLogs";

function NotificationSubscriber() {
  const { user } = UserAuth(); // Now we can access user because we are inside the Provider

  useEffect(() => {
    if (user?.uid) {
      console.log("User logged in, initializing notifications...");
      requestNotificationPermission(user.uid);
      
      onMessageListener().then(payload => {
        // This handles foreground alerts
        alert(`🚨 ${payload.notification.title}: ${payload.notification.body}`);
      }).catch(err => console.log('failed: ', err));
    }
  }, [user]);

  return null; // This component doesn't render anything
}

function App() {
  const [backendData, setBackendData] = useState("");

  useEffect(() => {
    fetch(`${API_URL}/`) // Flask route
      .then((res) => res.json())
      .then((data) => setBackendData(data.message))
      .catch((err) => console.error("Error fetching:", err));
  }, []);

  return (
    <>
    <AuthContextProvider>
      {/* <div style={{ textAlign: "center", marginTop: "50px" }}>
        <h1>React ↔ Flask Connection Test helloooo</h1>
        <p>{backendData ? backendData : "Loading..."}</p>
        </div> */}
        <NotificationSubscriber />
      <Routes>

        {/* PUBLIC PAGES */}
        {/* User public page */}
        <Route
          path="/"
          element={<PublicLayout><Home /></PublicLayout>}
        />
        <Route
          path="/login"
          element={<PublicLayout><Login /></PublicLayout>}
          />
        <Route
          path="/signup"
          element={<PublicLayout><Signup /></PublicLayout>}
          />
          {/* Admin public page */}
          {/* <Route
            path="/admin_home"
            element={<PublicLayout><Admin_Home /></PublicLayout>}
          /> */}
        <Route
          path="/admin_login"
          element={<PublicLayout><Admin_Login /></PublicLayout>}
        />
        <Route
          path="/admin_signup"
          element={<PublicLayout><Admin_Signup /></PublicLayout>}
        />

        {/* PRIVATE (LOGGED IN) PAGES */}
        {/* User private page */}
        <Route
          path="/account"
          element={<Protected><PrivateLayout><Account /></PrivateLayout></Protected>}
        />
        <Route
          path="/scanner"
          element={<Protected><PrivateLayout><Scanner /></PrivateLayout></Protected>}
        />
        <Route
          path="/verifiedList"
          element={<Protected><PrivateLayout><VerifiedWifi /></PrivateLayout></Protected>}
        />
        <Route
          path="/settings"
          element={<Protected><PrivateLayout><Settings /></PrivateLayout></Protected>}
        />
        <Route
          path="/logs"
          element={<Protected><PrivateLayout><Logs /></PrivateLayout></Protected>}
        />
        <Route
          path="/blocker"
          element={<Protected><PrivateLayout><Blocker /></PrivateLayout></Protected>}
        />
        <Route
          path="/threatLogs"
          element={<Protected><PrivateLayout><ThreatLogs /></PrivateLayout></Protected>}
        />
        {/* Admin private page */}
        <Route
          path="/admin_account"
          element={<ProtectedAdmin><PrivateLayoutAdmin><Admin_Account /></PrivateLayoutAdmin></ProtectedAdmin>}
        />
      <Route
          path="/manage_wifi"
          element={<ProtectedAdmin><PrivateLayoutAdmin><ManageWifi /></PrivateLayoutAdmin></ProtectedAdmin>}
        />
      <Route
          path="/threat_analysis"
          element={<ProtectedAdmin><PrivateLayoutAdmin><ThreatAnalysis /></PrivateLayoutAdmin></ProtectedAdmin>}
        />
        <Route
          path="/system_logs"
          element={<ProtectedAdmin><PrivateLayoutAdmin><SystemLogs /></PrivateLayoutAdmin></ProtectedAdmin>}
        />
      </Routes>
    </AuthContextProvider>
    </>
    
  );
}

export default App;
