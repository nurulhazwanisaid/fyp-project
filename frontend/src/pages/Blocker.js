import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { collection, onSnapshot, query, orderBy } from "firebase/firestore";
import { db } from "../firebase";
import "../styles/home.css";
import "../styles/table.css";

function Blocker() {
  const navigate = useNavigate();
  const location = useLocation();
  
  // Catch the threat passed from ThreatLogs (if any)
  const pendingThreat = location.state?.threat; 

  const [loading, setLoading] = useState(true);
  const [blockList, setBlockList] = useState([]);

  // Fetch the "blockList" from Firestore (Real-time)
  useEffect(() => {
    // query the root 'blockList' collection where the Python script saves data
    const q = query(collection(db, "blockList"), orderBy("detectedAt", "desc"));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const list = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data()
      }));
      setBlockList(list);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // Manual Block Function (Calls Flask Backend)
  const handleManualBlock = async (mac, ip) => {
    try {
      if(!window.confirm(`Are you sure you want to block MAC: ${mac}?`)) return;

      const res = await fetch("http://192.168.56.104:5000/block/manual", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mac: mac, ip: ip })
      });
      
      const data = await res.json();
      alert(data.message || "Block command sent.");
      
      // Navigate back to clear the pending state
      if(pendingThreat) navigate('/blocker'); 

    } catch (error) {
      console.error("Block failed:", error);
      alert("Failed to connect to backend.");
    }
  };

  // Manual Disconnect Function
  const handleEmergencyDisconnect = async () => {
    if(!window.confirm("Disconnect Wi-Fi immediately?")) return;
    
    try {
      await fetch("http://192.168.56.104:5000/disconnect_wifi", { method: "POST" });
      alert("Wi-Fi Disconnected.");
    } catch (err) {
      alert("Error sending disconnect command.");
    }
  };

  return (
    <>
      <div className="w-[300px] m-auto"></div>
      <div className="homepage">
        
        <div className="header-section">
          <h1>Blocked Devices Registry</h1>
          <p>History of devices blocked by the Auto-Defense System.</p>
        </div>

        {/* --- PENDING ACTION SECTION (Only shows if you clicked "Review" in ThreatLogs) --- */}
        {pendingThreat && (
          <div style={{ backgroundColor: "#fff3cd", padding: "20px", margin: "20px auto", maxWidth: "90%", borderRadius: "8px", border: "1px solid #ffeeba" }}>
            <h2 style={{color: "#856404", marginTop: 0}}>⚠ Action Required</h2>
            <p><strong>Threat Detected:</strong> {pendingThreat.attack_type}</p>
            <p><strong>Attacker MAC:</strong> {pendingThreat.attacker_mac}</p>
            <div style={{marginTop: "15px"}}>
                <button 
                    className="signup-btn" 
                    style={{backgroundColor: "#dc3545", marginRight: "10px"}}
                    onClick={() => handleManualBlock(pendingThreat.attacker_mac, pendingThreat.attacker_ip)}
                >
                    Block MAC Address
                </button>
                <button 
                    className="signup-btn"
                    onClick={() => navigate('/threats')} // Go back
                >
                    Cancel
                </button>
            </div>
          </div>
        )}

        {/* --- HISTORY TABLE --- */}
        <div className="scan-result-container">
            <div style={{textAlign: "right", marginBottom: "10px"}}>
                 <button onClick={handleEmergencyDisconnect} style={{backgroundColor: "red", color: "white", padding: "8px 15px", border: "none", borderRadius: "4px", cursor: "pointer"}}>
                    ⚠ Emergency Wi-Fi Kill
                 </button>
            </div>

          {loading ? (
            <p>Loading registry...</p>
          ) : blockList.length === 0 ? (
            <p>No blocked devices found.</p>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>No.</th>
                  <th>MAC Address</th>
                  <th>IP Address</th>
                  <th>Reason</th>
                  <th>Blocked At</th>
                  <th>Method</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {blockList.map((item, index) => (
                  <tr key={index}>
                    <td>{index + 1}</td>
                    <td>{item.mac || 'Unknown'}</td>
                    <td>{item.ip || 'N/A'}</td>
                    <td>{item.reason || 'Manual'}</td>
                    <td>{item.detectedAt?.seconds ? new Date(item.detectedAt.seconds * 1000).toLocaleString() : 'Just now'}</td>
                    <td>{item.blockMethod || 'iptables'}</td>
                    <td>
                        <span className="status-badge dangerous">BLOCKED</span>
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

export default Blocker;




// import React, { useState, useEffect } from 'react';
// import { useNavigate, Link } from 'react-router-dom';
// import { UserAuth } from '../context/AuthContext';
// import { collection, getDocs } from "firebase/firestore";
// import { db } from "../firebase";
// import "../styles/home.css";
// import "../styles/table.css";

// function Blocker() {
//   const { user } = UserAuth();
//   const { logOut } = UserAuth();
//   const navigate = useNavigate();
//   const [loading, setLoading] = useState(true);
//   const [blockList, setBlockList] = useState([]);

//   const [countdown, setCountdown] = useState(null);
//   const [blockedIP, setBlockedIP] = useState(null);
//   const [autoDisconnect, setAutoDisconnect] = useState(false);

    
    
//     // const handleSignOut = async () => {
//     // try {
//     //     await logOut();
//     //     navigate('/');
//     //     console.log('You are logged out');
//     // } catch (error) {
//     //     console.log(error);
//     // }
//     // };

//     const handleActionBlock = async (ip, logsId) => {
//     try {
//       // const { user } = UserAuth(); // Error: hooks cannot be called conditionally
//       await fetch("http://localhost:5000/block/ip", {
//         method: "POST",
//         headers: {
//           "Content-Type": "application/json"
//         },
//         body: JSON.stringify({
//           user: user.uid,
//           ip: ip,
//           logsId: logsId
//         })
//       });

//       console.log("IP blocked successfully:", ip);
//     } catch (error) {
//       console.error("Failed to block IP:", error);
//     }
//   };

//   useEffect (() => {
//     if (!user) return;
//         const fetchBlockList = async () => {
//           try {
//             const querySnapshot = await getDocs(collection(db, "users", user.uid, "threatLogs"));
//             const list = querySnapshot.docs.map((doc) => ({
//                 id: doc.id,
//                 ...doc.data()
//             }));
//             setBlockList(list);
//           } catch (err) {
//             console.error("Failed to fetch suspicious devices list:", err);
//           } finally {
//             setLoading(false);
//           }
//         };
    
//         fetchBlockList();
//         }, [user]);


//     const simulateAttack = async () => {
//       const dummyAttackerIP = "192.168.1.123";
    
//       if (!user || !user.uid) {
//         alert("User not loaded yet. Please wait.");
//         return;
//       }

//       setBlockedIP(dummyAttackerIP);

//       const userChoice = window.confirm(
//         `Suspicious activity detected!\n\n` +
//         `IP: ${dummyAttackerIP}\n\n` +
//         `OK = Disconnect immediately\n` +
//         `Cancel = Auto disconnect in 5 seconds`
//       );

//       if (userChoice) {
//         disconnectNow("MANUAL");
//         return;
//       } else {
//         // Auto mode
//         alert("You will be disconnected in 5 seconds.");
//         setCountdown(5);
//         setAutoDisconnect(true);
//       }

    

//       try {
//         await fetch("http://localhost:5000/simulate/deauth", {
//           method: "POST",
//           headers: { "Content-Type": "application/json" },
//           body: JSON.stringify({
//             user: user.uid,
//             ip: dummyAttackerIP,
//             mode: "PENDING"
//           })
//         });
//       } catch (err) {
//         console.error("Error blocking:", err);
//       }
//     };

//     const disconnectNow = async (mode) => {
//       alert(
//         mode === "MANUAL"
//           ? "Disconnected immediately by user"
//           : "Auto disconnected by system"
//       );

//       await fetch("http://localhost:5000/block/ip", {
//         method: "POST",
//         headers: { "Content-Type": "application/json" },
//         body: JSON.stringify({
//           user: user.uid,
//           ip: blockedIP,
//           mode: mode
//         })
//       });

//       setAutoDisconnect(false);
//       setCountdown(null);
//     };



//     useEffect(() => {
//       if (!autoDisconnect || countdown === null) return;

//       if (countdown === 0) {
//         disconnectNow("AUTO");
//         return;
//       }

//       const timer = setTimeout(() => {
//         setCountdown(prev => prev - 1);
//       }, 1000);

//       return () => clearTimeout(timer);
//     }, [countdown, autoDisconnect]);


        
//   return (
//     <>
//             <div className="w-[300px] m-auto"></div>
//             <div className="homepage">
//             </div>
    
//             <div className="header-section">
//                 <h1>List of Suspicious Devices</h1>
//                 <p>These are the devices that were found to make an attempt to intrude your safety.</p>
//             </div>
//             <div className="scan-result-container">
//             {loading ? (
//               <p>Loading list...</p>
//             ) : blockList.length === 0? (
//                 <p>No suspicious devices found.</p>
//             ) : (
//               <table className="data-table">
//                 <thead>
//                   <tr>
//                     <th>No.</th>
//                     {/* <th>SSID</th> */}
//                     <th>MAC Address</th>
//                     <th>IP Address</th>
//                     <th>Reason</th>
//                     <th>Detection Time</th>
//                     {/* <th>Block Method</th> */}
//                     <th>Status</th>
//                     <th>Action</th>
//                   </tr>
//                 </thead>
//                 <tbody>
//                   {blockList.map((item, index) => (
//                     <tr key={index}>
//                       <td>{index + 1}</td>
//                       {/* <td>{item.ssid || 'Unknown'}</td> */}
//                       <td>{item.mac || 'Unknown'}</td>
//                       <td>{item.ip || 'Unknown' }</td>
//                       <td>{item.reason || '-'}</td>
//                       <td>{item.detectedAt?.toDate().toLocaleString() || '-'}</td>
//                       {/* <td>{item.blockMethod || '-'}</td> */}
//                       <td>{item.status || '-'}</td>
//                       <td>
//                         <button onClick={() => handleActionBlock(item.ip, item.id)} className="signup-btn">
//                           Block
//                         </button>
//                         <button onClick={() => simulateAttack(item.ip, item.id)} className="signup-btn">
//                           Disconnect
//                         </button>
//                       </td>
//                     </tr>
//                   ))}
//                 </tbody>
//               </table>
//             )}
//           </div>
//           </>
//         );
//       }
    

// export default Blocker