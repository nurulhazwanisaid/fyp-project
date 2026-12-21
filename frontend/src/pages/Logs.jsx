import React, { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom'; 
import { UserAuth } from '../context/AuthContext';
import "../styles/home.css";
import "../styles/logs.css";

function Logs() {
  const { logOut } = UserAuth();
  const navigate = useNavigate();
  const location = useLocation(); // Hook to access passed data

  const [scanData, setScanData] = useState([]);
  const [loading, setLoading] = useState(true);

  const handleSignOut = async () => {
    try {
      await logOut();
      navigate('/');
      console.log('You are logged out');
    } catch (error) {
      console.log(error);
    }
  }

  useEffect(() => {
    // Check if data was passed from Scanner.jsx
    if (location.state && location.state.scanResults) {
      console.log("Loaded data from navigation state:", location.state.scanResults);
      setScanData(location.state.scanResults);
      setLoading(false);
    } else {
      // Fallback: If user refreshes page directly on /logs, data is lost.
      // You can either redirect back to scan or show empty state.
      console.log("No data found in state.");
      setLoading(false);
    }
  }, [location]);

  return (
    <>
      <div className='w-[300px] m-auto'></div>
      <div className="homepage">

        <div className="header-section">
          <h1>Scan Result</h1>
          <p>Below are the results from the most recent Wi-Fi scan.</p>
        </div>
        
        <div className="scan-result-container">
          {loading ? (
            <p>Loading scan results...</p>
          ) : scanData.length === 0 ? (
            <div style={{textAlign: "center", padding: "20px"}}>
                <p>No scan data available.</p>
                <button onClick={() => navigate('/scanner')} className="scan-button" style={{marginTop:"10px"}}>
                    Go back to Scanner
                </button>
            </div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>No.</th>
                  <th>SSID</th>
                  <th>BSSID</th>
                  <th>Signal</th>
                  <th>Encryption</th>
                  <th>Status</th>
                  <th>Reason</th>
                </tr>
              </thead>
              <tbody>
                {scanData.map((item, index) => (
                  <tr key={index}>
                    <td>{index + 1}</td>
                    <td>{item.ssid || 'Hidden/Unknown'}</td>
                    <td>{item.bssid}</td>
                    <td>{item.signal} dBm</td>
                    <td>{item.encryption}</td>
                    <td>
                      {/* Status Badge Logic */}
                      <span className={`status-badge ${item.status ? item.status.toLowerCase() : 'unknown'}`}>
                        {item.status || 'Unknown'}
                      </span>
                    </td>
                    {/* Join the alerts array into a string */}
                    <td style={{ color: "red", fontSize: "0.9em" }}>
                       {item.alerts && item.alerts.length > 0 ? item.alerts.join(", ") : "None"}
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

export default Logs;





// import React, {useEffect, useState} from 'react';
// import { useNavigate, Link } from 'react-router-dom';
// import { UserAuth } from '../context/AuthContext';
// import "../styles/home.css";
// import "../styles/logs.css";


// function Logs() {
//     const {logOut} = UserAuth();
//     const navigate = useNavigate();
//     const [scanData, setScanData] = useState([]);
//     const [loading, setLoading] = useState(true);

//      const handleSignOut = async () => {
//         try {
//             await logOut();
//             navigate('/');
//             console.log('You are logged out');
//         } catch (error) {
//             console.log(error);
//         }
//     }

//     useEffect (() => {
//         const fetchResults = async () => {
//       try {
//         const res = await fetch('http://192.168.206.55:5000/results');
//         const data = await res.json();
//         setScanData(data);
//       } catch (err) {
//         console.error('Failed to fetch scan results:', err);
//       } finally {
//         setLoading(false);
//       }
//     };

//     fetchResults();
//     }, []);


//   return (
//     <><div className='w-[300px] m-auto'></div>
//         <div className="homepage">

//         <div className="header-section">
//             <h1>Scan Result</h1>
//             <p>Below are the results from the most recent Wi-Fi scan.</p>
//         </div>
//         <div className="scan-result-container">
//         {loading ? (
//           <p>Loading scan results...</p>
//         ) : (
//           <table className="data-table">
//             <thead>
//               <tr>
//                 <th>No.</th>
//                 <th>SSID</th>
//                 <th>BSSID</th>
//                 <th>Signal Strength</th>
//                 <th>Status</th>
//                 <th>Reason</th>
//               </tr>
//             </thead>
//             <tbody>
//               {scanData.map((item, index) => (
//                 <tr key={index}>
//                   <td>{index + 1}</td>
//                   <td>{item["wlan.ssid"] || 'Unknown'}</td>
//                   <td>{item["wlan.bssid"]}</td>
//                   <td>{item["avg_rssi"].toFixed(2)}</td>
//                   <td>
//                     <span className={`status-badge ${item["verdict"] || 'unknown'}`}>
//                       {item["verdict"] ? item["verdict"].charAt(0).toUpperCase() + item["verdict"].slice(1) : 'Unknown'}
//                     </span>
//                   </td>
//                   <td>{item["reasons"]}</td>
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

// export default Logs;