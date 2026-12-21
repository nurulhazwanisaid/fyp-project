import {React, useEffect, useState} from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { UserAuth } from '../../context/AuthContext';
import "../../styles/home.css";
import NavbarAdmin from '../../component/NavbarAdmin';
import { collection, 
          query, 
          orderBy,
          getDocs,
          doc,
          updateDoc,
          serverTimestamp,
          addDoc
        } from 'firebase/firestore';
import { db } from '../../firebase';

function ManageWifi() {
    const {logOut, user} = UserAuth();
    const navigate = useNavigate();
    const [wifi, setWifi] = useState([]);
    const [loading, setLoading] = useState(true);
    

    const handleSignOut = async () => {
        try {
            await logOut();
            navigate('/admin_login');
            console.log('You are logged out');
        } catch (error) {
            console.log(error);
        }
    }

    useEffect (() => {
        const fetchWifi = async () => {
            try {
                const q = query(
                    collection(db, "globalWifiList"),
                    orderBy("lastSeen", "desc")
                );

                const snapshot = await getDocs(q);
                const wifiData = snapshot.docs.map(doc => ({
                    id: doc.id,
                    ...doc.data()
                }));

                setWifi(wifiData);
            } catch (error) {
                console.error("Error fetching Wi-Fi:", error);
            } finally {
                setLoading(false);
            }
        };

        fetchWifi();
    }, []);

    const updateWifiStatus = async (wifiId, newStatus) => {
        try {
          const wifiRef = doc(db, "globalWifiList", wifiId);

          await updateDoc(wifiRef, {
              status: newStatus,
              verifiedBy: user?.email || "Admin",
              verifiedAt: serverTimestamp()
          });

            // Log admin action
            await addDoc (collection(db, "systemLogs"), {
                action: "wifi verification",
                wifiId,
                newStatus,
                admin: user.email,
                timestamp: serverTimestamp()
            });

            // Update UI
            setWifi(prev =>
                prev.map(w =>
                    w.id === wifiId ? { ...w, status: newStatus } : w
                )
            );
            
            alert(`Network marked as ${newStatus}`);
        } catch (error) {
            console.error("Failed to update Wi-Fi:", error);
        }
    };


return (
       <><div className='w-[300px] m-auto'></div>
       
        <div className="homepage">

      <div className="header-section">
        <h1>Wi-Fi Management</h1>
        <p></p>
        </div>
        <div className="scan-result-container">
        {loading ? (
          <p>Loading data...</p>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>No.</th>
                <th>SSID</th>
                <th>BSSID</th>
                <th>Signal Strength</th>
                <th>Encryption</th>
                <th>Status</th>
                <th>First Seen</th>
                <th>Last Seen</th>
                <th>Verified By</th>
                <th>Verified At</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {wifi.map((item, index) => (
                <tr key={item.id}>
                  <td>{index + 1}</td>
                  <td>{item.ssid || "Unknown"}</td>
                  <td>{item.bssid || "-"}</td>
                  <td>{item.signal || "-"}</td>
                  <td>{item.encryption || "-"}</td>
                  <td>
                    <span 
                      className="status-badge"
                      style={{
                          // Dynamic colors based on status
                          backgroundColor: 
                              item.status === 'verified' ? '#d4edda' : 
                              item.status === 'suspicious' ? '#f8d7da' : '#e2e3e5', // Grey for pending
                          color: 
                              item.status === 'verified' ? '#155724' : 
                              item.status === 'suspicious' ? '#721c24' : '#383d41',
                          padding: "5px 10px",
                          borderRadius: "15px",
                          fontWeight: "bold",
                          textTransform: "capitalize"
                      }}
                    >
                      {/* If no status exists yet, show 'Pending' */}
                      {item.status || "Pending Review"}
                    </span>
                  </td>
                  <td>
                    {item.firstSeen?.toDate
                      ? item.firstSeen.toDate().toLocaleString()
                      : "-"}
                  </td>
                  <td>
                    {item.lastSeen?.toDate
                      ? item.lastSeen.toDate().toLocaleString()
                      : "-"}
                  </td>
                  <td>{item.verifiedBy || "None"}</td>
                  <td>{item.verifiedAt || "None"}</td>
                  <td>
                    <button
                        className="btn-verify"
                        onClick={() => updateWifiStatus(item.id, "verified")}
                    >
                        Verify
                    </button>

                    <button
                        className="btn-sus"
                        onClick={() => updateWifiStatus(item.id, "suspicious")}
                    >
                        Mark Suspicious
                    </button>
                    </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
    </>
)
}

export default ManageWifi