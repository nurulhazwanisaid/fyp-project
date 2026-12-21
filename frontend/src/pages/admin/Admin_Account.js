import React, { useEffect, useState } from 'react'; 
import { useNavigate } from 'react-router-dom';
import { UserAuth } from '../../context/AuthContext';
import "../../styles/home.css";
import "../../styles/dashboard.css";
import { 
    collection, 
    getCountFromServer, 
    query, 
    where, 
    orderBy, 
    limit, 
    getDocs 
} from 'firebase/firestore';
import { db } from '../../firebase';

function Admin_Account() {
    const { logOut, user } = UserAuth();
    const navigate = useNavigate();
    const [totalWifi, setTotalWifi] = useState(0);
    const [verifiedWifi, setVerifiedWifi] = useState(0);
    const [threatCount, setThreatCount] = useState(0);
    const [recentThreat, setRecentThreats] = useState([]);
    const [recentWifi, setRecentWifi] = useState([]);

    // Total Wi-Fi Scanned (from globalWifiList)
    const getTotalWifiScanned = async () => {
        const coll = collection(db, "globalWifiList");
        const snap = await getCountFromServer(coll);
        setTotalWifi(snap.data().count);
    };

    // Verified Count (Status must be exactly 'verified')
    const getVerifiedWifiCount = async () => {
        const q = query(
            collection(db, "globalWifiList"),
            where("status", "==", "verified") 
        );
        const snap = await getCountFromServer(q);
        setVerifiedWifi(snap.data().count);
    };

    // Threat Count
    const getThreatCount = async () => {
        const coll = collection(db, "globalThreats"); 
        const snap = await getCountFromServer(coll);
        setThreatCount(snap.data().count);
    };

    // Recent Threats
    const getRecentThreats = async () => {
        const q = query(
            collection(db, "globalThreats"),
            orderBy("timestamp", "desc"),
            limit(5)
        );
        const snap = await getDocs(q);
        setRecentThreats(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    };

    // Recently Scanned Wi-Fi 
    const getRecentWifi = async () => {
        const q = query(
            collection(db, "globalWifiList"),
            orderBy("lastSeen", "desc"), 
            limit(5)
        );
        const snapshot = await getDocs(q);
        setRecentWifi(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    };

    useEffect(() => {
        getTotalWifiScanned();
        getVerifiedWifiCount();
        getThreatCount();
        getRecentThreats();
        getRecentWifi();
    }, []);

    return (
  <div className="homepage">
    <div className="dashboard-header">
      <h2>Welcome, {user?.displayName}</h2>
      <h1>Admin Dashboard</h1>
    </div>

    <div className="dashboard-container">
      
      <div className="stats-grid">
        <div className="card1 info-card">
          <div className="card-header"><h3>Total Wi-Fi Scanned</h3></div>
          <h1 className="card1-desc">{totalWifi}</h1>
        </div>

        <div className="card1 safe-card">
          <div className="card-header"><h3>Legit Wi-Fi Verified</h3></div>
          <h1 className="card1-desc">{verifiedWifi}</h1>
        </div>

        <div className="card1 threat-card">
          <div className="card-header"><h3>Total Threats</h3></div>
          <h1 className="card1-desc">{threatCount}</h1>
        </div>
      </div>

      <div className="tables-grid">
        <div className="card2 sus-card">
          <div className="card-header"><h3>Recent Detected Threats</h3></div>
          <div className="table-card">
            <table className="dashboard-table">
              <thead>
                <tr>
                  <th>Time</th>
                  <th>Type</th>
                  <th>SSID</th>
                  <th>Severity</th>
                </tr>
              </thead>
              <tbody>
                {recentThreat.map(threat => (
                  <tr key={threat.id}>
                    <td>{threat.detected_at?.toDate ? threat.detected_at.toDate().toLocaleTimeString() : 'Recent'}</td>
                    <td>{threat.attack_type || 'Unknown'}</td>
                    <td>{threat.ssid || 'Hidden'}</td>
                    <td>
                        <span className={`badge ${threat.severity === 'High' ? 'high' : 'warn'}`}>
                            {threat.severity || 'High'}
                        </span>
                    </td>
                </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card2 info-card">
          <div className="card-header"><h3>Recently Scanned Wi-Fi</h3></div>
          <div className="table-card">
            <table className="dashboard-table">
              <thead>
                <tr>
                  <th>SSID</th>
                  <th>Signal</th>
                  <th>Security</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {recentWifi.map(wifi => (
                  <tr key={wifi.id}>
                    <td>{wifi.ssid}</td>
                    <td>{wifi.signal}</td>
                    <td>{wifi.encryption}</td>
                    <td>
                      <span className={`badge ${wifi.status === "verified" ? "legit" : "warn"}`}>
                        {wifi.status || "unverified"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  </div>
);
}

export default Admin_Account;