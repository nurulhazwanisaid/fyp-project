import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { UserAuth } from '../context/AuthContext';
import "../styles/home.css";
import "../styles/scanner.css";

function Scanner() {
  const { user, logOut } = UserAuth(); // Get 'user' from AuthContext
  const navigate = useNavigate();
  const [scanning, setScanning] = useState(false);

  const handleScan = async () => {
    // Start animation immediately
    setScanning(true);

    try {
      // Point to the correct endpoint (/scan_wifi)
      // Send the User ID in the body
      const res = await fetch('http://192.168.56.104:5000/scan_wifi', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          user: user?.uid, // Send the Firebase UID so backend can save it properly
          deviceId: "web-client" // Helps backend tracking
        }),
      });

      if (!res.ok) {
        const text = await res.text();
        console.error('Scan failed:', text);
        setScanning(false);
        alert('Scan failed. Server said: ' + text);
        return;
      }

      const data = await res.json();
      console.log('Scan Results:', data);

      // Navigate to Logs and pass the data
      // pass 'state' so the /logs page has the data immediately.
      navigate('/logs', { state: { scanResults: data.results } });

    } catch (err) {
      console.error('Error:', err);
      setScanning(false);
      alert('Error connecting to scanner backend.');
    }
  };

  return (
    <div className="homepage">
      <div className="scanner-container">
        <div className={`radar ${scanning ? "active" : ""}`}>
          {!scanning && (
            <button className="scan-button" onClick={handleScan}>
              Scan Now
            </button>
          )}
          {scanning && <div className="scanner-line"></div>}
        </div>
        {scanning && <p className="scanning-text">Scanning Wi-Fi networks...</p>}
      </div>
    </div>
  );
}

export default Scanner;





// import React, { useState } from 'react';
// import { useNavigate, Link } from 'react-router-dom';
// import { UserAuth } from '../context/AuthContext';
// import "../styles/home.css";
// import "../styles/scanner.css";
// import Navbar from '../component/Navbar';

// function Scanner() {
//   const { logOut } = UserAuth();
//   const navigate = useNavigate();
//   const [scanning, setScanning] = useState(false);

//   const handleSignOut = async () => {
//     try {
//       await logOut();
//       navigate('/');
//       console.log('You are logged out');
//     } catch (error) {
//       console.log(error);
//     }
//   };

//   const handleScan = async () => {
//   try {
//     const res = await fetch('http://192.168.206.55:5000/scan', {
//       method: 'POST',
//     });

//     if (!res.ok) {
//       // read text (might be HTML error) for easier debugging
//       const text = await res.text();
//       console.error('Scan start failed, server replied:', text);
//       alert('Scan failed to start. See console for server response.');
//       return;
//     }

//     // If response is ok, parse JSON
//     const data = await res.json();
//     console.log('Scan start response:', data);
//     alert(data.message || 'Scan started');

//     // start local UI scanning animation & navigate
//     setScanning(true);
//     setTimeout(() => navigate('/logs'), 5000);
//   } catch (err) {
//     console.error('Failed to start scan:', err);
//     alert('Error starting scan. See console for details.');
//   }
// };

//   return (
//     <>
//       <div className="w-[300px] m-auto"></div>
//       <div className="homepage">
//         {/* Navbar */}
//         {/* <Navbar handleSignOut={handleSignOut}/> */}

//         <div className="scanner-container">
//           <div className={`radar ${scanning ? "active" : ""}`}>
//             {!scanning && (
//               <button className="scan-button" onClick={handleScan}>
//                 Scan Now
//               </button>
//             )}
//             {scanning && <div className="scanner-line"></div>}
//           </div>
//           {scanning && <p className="scanning-text">Scanning Wi-Fi networks...</p>}
//         </div>
//       </div>
//     </>
//   );
// }

// export default Scanner;
