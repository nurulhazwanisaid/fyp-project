import React, { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { UserAuth } from '../context/AuthContext';
import { collection, onSnapshot, query, orderBy, doc, updateDoc } from 'firebase/firestore';    
import { db } from '../firebase';
import "../styles/home.css";
import "../styles/logs.css";

// ---  POPUP COMPONENT (The Red Alert Box) ---
const DisconnectModal = ({ threat, countdown, onCancel, onDisconnect }) => {
  if (!threat) return null;
  return (
    <div className="modal-overlay" style={styles.overlay}>
      <div className="modal-content" style={styles.modal}>
        <h2 style={{color: "#d9534f"}}>⚠ Security Alert!</h2>
        <p><strong>Threat Detected:</strong> {threat.attack_type}</p>
        <p>A rogue device (MAC: {threat.attacker_mac}) was detected.</p>
        
        <div style={styles.timerBox}>
          <p>Auto-disconnecting Wi-Fi in:</p>
          <h1 style={{fontSize: "40px", margin: "10px 0"}}>{countdown}s</h1>
        </div>

        <div style={styles.buttonGroup}>
          <button onClick={onCancel} style={styles.cancelBtn}>
            FALSE POSITIVE (Cancel)
          </button>
          <button onClick={onDisconnect} style={styles.disconnectBtn}>
            DISCONNECT NOW
          </button>
        </div>
      </div>
    </div>
  );
};

// --- MAIN COMPONENT ---
function ThreatLogs() {
  const { user } = UserAuth();
  const navigate = useNavigate();
  
  // State for Table Data
  const [threatData, setThreatData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [monitorStatus, setMonitorStatus] = useState("Unknown");

  // State for Popup Logic
  const [activeThreat, setActiveThreat] = useState(null); 
  const [countdown, setCountdown] = useState(5);
  const timerRef = useRef(null); 

  // --- EFFECT A: Check if Python Monitor is Running ---
  useEffect(() => {
    const checkMonitor = async () => {
      try {
        const res = await fetch("http://192.168.56.104:5000/monitor/status");
        const data = await res.json();
        setMonitorStatus(data.status); 
      } catch (err) {
        console.log("Could not check monitor status");
      }
    };
    checkMonitor();
  }, []);

  // --- EFFECT B: Real-time Threat Listener ---
  useEffect(() => {
    // We listen to the global 'threatLogs' collection
    const q = query(collection(db, "threatLogs"), orderBy("timestamp", "desc"));
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const logs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setThreatData(logs);
      setLoading(false);

      // TRIGGER LOGIC: Check if the newest log needs user attention
      if (logs.length > 0) {
        const latest = logs[0];
        
        // Triggers ONLY if status is "Blocked & Pending Disconnect"
        if (latest.status === "Blocked & Pending Disconnect" && (!activeThreat || activeThreat.id !== latest.id)) {
            triggerCountdown(latest);
        }
      }
    });

    // Cleanup: Stop listening if user leaves the page
    return () => {
        unsubscribe();
        if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [activeThreat]); 

  // --- HELPER: Start the 5-second Timer ---
  const triggerCountdown = (threat) => {
    console.log("Starting countdown for:", threat.id);
    setActiveThreat(threat);
    setCountdown(5);

    if (timerRef.current) clearInterval(timerRef.current);

    timerRef.current = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
            clearInterval(timerRef.current);
            handleConfirmDisconnect(threat); // Time's up -> Auto Disconnect
            return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  // --- ACTION: Disconnect Wi-Fi (Manual or Auto) ---
  const handleConfirmDisconnect = async (threat) => {
    if (timerRef.current) clearInterval(timerRef.current);
    
    try {
        // Tell Python to kill the Wi-Fi
        await fetch("http://192.168.56.104:5000/disconnect_wifi", { method: "POST" });
        
        // Update Firebase so the popup stops showing
        const threatRef = doc(db, "threatLogs", threat.id);
        await updateDoc(threatRef, { 
            status: "Disconnected (Auto/Manual)", 
            actionTaken: "Wi-Fi Interface Down" 
        });

        alert("Wi-Fi disconnected for safety.");
        setActiveThreat(null);

    } catch (error) {
        console.error("Disconnect failed", error);
    }
  };

  // --- ACTION: Cancel (False Positive) ---
  const handleCancel = async () => {
    if (timerRef.current) clearInterval(timerRef.current);
    
    if (activeThreat) {
        // Just update Firebase to say "Allowed"
        const threatRef = doc(db, "threatLogs", activeThreat.id);
        await updateDoc(threatRef, { 
            status: "Allowed by User (False Positive)", 
            actionTaken: "Disconnect Cancelled" 
        });
    }
    setActiveThreat(null);
  };

  // --- ACTION: Review Button (Go to Blocker Page) ---
  const handleReviewAction = (threatItem) => {
    navigate('/blocker', { state: { threat: threatItem } });
  };

  // --- ACTION: Toggle Monitor (Start/Stop Python Script) ---
  const handleToggleMonitor = async () => {
    const endpoint = monitorStatus === "running" ? "/monitor/stop" : "/monitor/start";
    try {
        await fetch(`http://192.168.56.104:5000${endpoint}`, { method: 'POST' });
        setMonitorStatus(monitorStatus === "running" ? "stopped" : "running");
        alert(`Monitor ${monitorStatus === "running" ? "Stopping" : "Starting"}...`);
    } catch (e) {
        alert("Error toggling monitor");
    }
  };

  return (
    <>
      {/*  CONDITIONAL RENDER: The Red Popup */}
      {activeThreat && (
        <DisconnectModal 
            threat={activeThreat} 
            countdown={countdown} 
            onCancel={handleCancel} 
            onDisconnect={() => handleConfirmDisconnect(activeThreat)} 
        />
      )}

      <div className='w-[300px] m-auto'></div>
      <div className="homepage">
        
        <div className="header-section">
          <h1>Threat Logs</h1>
          <p>Real-time threat detection history.</p>
          
          {/* Monitor Status Button */}
          <div className="monitor-control" style={{ marginTop: "10px" }}>
            Status: <strong style={{ color: monitorStatus === "running" ? "green" : "red" }}>
              {monitorStatus.toUpperCase()}
            </strong>
            <button 
                onClick={handleToggleMonitor}
                style={{ marginLeft: "15px", padding: "5px 10px", cursor: "pointer" }}
            >
                {monitorStatus === "running" ? "Stop Protection" : "Start Protection"}
            </button>
          </div>
        </div>

        <div className="scan-result-container">
          {loading ? (
            <p>Listening for threats...</p>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>No.</th>
                  <th>Attack Type</th>
                  <th>Attacker MAC</th>
                  <th>Severity</th>
                  <th>Status</th>
                  <th>Time</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {threatData.map((item, index) => (
                  <tr key={item.id} style={{backgroundColor: item.status.includes("Pending") ? "#fff3cd" : "white"}}>
                    <td>{index + 1}</td>
                    <td>{item.attack_type || "Unknown"}</td>
                    <td>{item.attacker_mac || "-"}</td>
                    
                    <td>
                      <span className={`status-badge ${item.severity ? item.severity.toLowerCase() : "unknown"}`}>
                        {item.severity || "Unknown"}
                      </span>
                    </td>

                    <td style={{fontWeight: item.status.includes("Pending") ? "bold" : "normal"}}>
                        {item.status}
                    </td> 

                    <td>
                      {item.timestamp?.seconds 
                        ? new Date(item.timestamp.seconds * 1000).toLocaleTimeString() 
                        : "Just now"}
                    </td>

                    <td>
                        {/* Logic: If already blocked/disconnected, show Checkmark. Else show Review button. */}
                        {item.status.includes("Disconnected") || item.status.includes("Allowed") ? (
                            <span>{item.status.includes("Allowed") ? "User Allowed" : "✔ Mitigated"}</span>
                        ) : (
                            <button 
                                className="action-btn-review"
                                onClick={() => handleReviewAction(item)}
                                style={{ backgroundColor: "#ffc107", border: "none", padding: "5px 10px", borderRadius: "4px", cursor: "pointer" }}
                            >
                                Review
                            </button>
                        )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </>
  );
}

// ---  STYLES (Internal CSS for Modal) ---
const styles = {
    overlay: {
        position: "fixed", top: 0, left: 0, right: 0, bottom: 0,
        backgroundColor: "rgba(0,0,0,0.8)", zIndex: 1000,
        display: "flex", justifyContent: "center", alignItems: "center"
    },
    modal: {
        backgroundColor: "white", padding: "30px", borderRadius: "10px",
        textAlign: "center", width: "400px", boxShadow: "0 0 20px red"
    },
    timerBox: {
        margin: "20px 0", padding: "10px", backgroundColor: "#f8f9fa", borderRadius: "5px"
    },
    buttonGroup: {
        display: "flex", justifyContent: "space-between", gap: "10px"
    },
    disconnectBtn: {
        backgroundColor: "#d9534f", color: "white", border: "none", padding: "10px 20px", borderRadius: "5px", cursor: "pointer", fontWeight: "bold", flex: 1
    },
    cancelBtn: {
        backgroundColor: "#6c757d", color: "white", border: "none", padding: "10px 20px", borderRadius: "5px", cursor: "pointer", flex: 1
    }
};

export default ThreatLogs;





// import React, {useEffect, useState} from 'react';
// import { useNavigate, Link } from 'react-router-dom';
// import { UserAuth } from '../context/AuthContext';
// import { collection, getDocs, query, orderBy } from 'firebase/firestore';   
// import { db } from '../firebase';
// import "../styles/home.css";
// import "../styles/logs.css";
// import { getAuth } from 'firebase/auth';

// function ThreatLogs() {
//     const {logOut} = UserAuth();
//         const navigate = useNavigate();
//         const [threatData, setThreatData] = useState([]);
//         const [loading, setLoading] = useState(true);
    
//          const handleSignOut = async () => {
//             try {
//                 await logOut();
//                 navigate('/');
//                 console.log('You are logged out');
//             } catch (error) {
//                 console.log(error);
//             }
//         }
    
//         useEffect(() => {
//         const fetchThreatLogs = async (uid) => {
//           try {
//             const auth = getAuth();
//             const user = auth.currentUser;
//             console.log("Current user in ThreatLogs:", user.uid); 
            
//             if (!user) {
//               console.error("No authenticated user found.");
//               return;
//             }

//             const logsRef = collection(db, "users", auth.currentUser.uid, "threatLogs");
//             const snapshot = await getDocs(logsRef);

//             const logs = snapshot.docs.map(doc => ({
//               id: doc.id,
//               ...doc.data()
//             }));

//             setThreatData(logs);

//           // Auto-disconnect WiFi after detecting threats
//           logs.forEach(log => {
//             if (log.severity === "High" && log.status !== "Disconnected") {
//               fetch("http://localhost:5000/disconnect_wifi", {
//                 method: "POST",
//                 headers: {"Content-Type": "application/json"},
//                 body: JSON.stringify({
//                   user: user.uid,
//                   reason: "High severity threat detected",
//                   logsId: log.id
//                 })
//               });
//             }
//           });
//             } catch (err) {
//             console.error("Failed to fetch threat logs:", err);
//           } finally {
//             setLoading(false);
//           }
//         };

//         fetchThreatLogs();
//       }, []);


//   return (
//   <><div className='w-[300px] m-auto'></div>
//         <div className="homepage">


//         <div className="header-section">
//             <h1>Threat Logs</h1>
//             <p>These are the threats detected that possibly harm your devices.</p>
//         </div>
//         <div className="scan-result-container">
//         {loading ? (
//           <p>Loading threat logs...</p>
//         ) : (
//           <table className="data-table">
//             <thead>
//               <tr>
//                 <th>No.</th>
//                 <th>SSID</th>
//                 <th>Attacker IP</th>
//                 <th>Attacker MAC</th>
//                 <th>Attack Type</th>
//                 <th>Severity</th>
//                 <th>Status</th>
//                 <th>Time Detected</th>
//                 <th>Action Taken</th>
//               </tr>
//             </thead>
//             <tbody>
//               {threatData.map((item, index) => (
//                 <tr key={item.id}>
//                   <td>{index + 1}</td>
//                   <td>{item.ssid || "Unknown"}</td>
//                   <td>{item.attacker_ip || "-"}</td>
//                   <td>{item.attacker_mac || "-"}</td>
//                   <td>{item.attack_type || "-"}</td>
//                   <td>
//                     <span style={{ color: 'black' }} className={`status-badge ${item.severity || "unknown"}`}>
//                       {item.severity || "Unknown"}
//                     </span>
//                   </td>
//                   <td>{item.status || "Detected"}</td>
//                   <td>
//                     {item.time?.toDate
//                       ? item.time.toDate().toLocaleString()
//                       : "-"}
//                   </td>
//                   <td>{item.actionType || "None"}</td>
//                 </tr>
//               ))}
//             </tbody>
//           </table>
//         )}
//       </div>
//     </div>
//     </>
//   );
// }

// export default ThreatLogs