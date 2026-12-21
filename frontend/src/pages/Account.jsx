import React from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { UserAuth } from '../context/AuthContext';
import "../styles/home.css";
import wifiImg from "../assets/wifi.png";
import blockImg from "../assets/blocked.png";
import wifisecImg from "../assets/private.png";
import Navbar from '../component/Navbar';

function Account() {
    const {logOut, user} = UserAuth();
    const navigate = useNavigate();

     const handleSignOut = async () => {
        try {
            await logOut();
            navigate('/');
            console.log('You are logged out');
        } catch (error) {
            console.log(error);
        }
    }

    const simulateDeauth = async () => {
      await fetch("http://localhost:5000/simulate/deauth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ user: user.uid })
      });

      alert("Deauthentication attack detected!");
    };

  return (
    <><div className='w-[300px] m-auto'></div>
       
        {/* <button onClick={handleSignOut} className='border py-2 px-5 mt-10'>Logout</button> */}
        <div className="homepage">

      {/* Hero Section */}
        <section className="hero">
         {/* <button onClick={simulateDeauth}>
    Simulate Deauth Attack
  </button> */}

       <h1>Welcome, {user?.displayName}</h1>
        <h1>Stay protected on public Wi-Fi</h1>
        <div className="hero-subtext">
          <p>Monitor nearby networks, detect threats, and stay safe while connected
              to public wireless networks.</p>
        </div>

        {/* Card Section */}
        <div className="card-section">
              {/* MAC/IP Blocker */}
          <div className="card red-card">
            <div className="card-header">
              {/* <div className="card-icon">📡</div> */}
              <img src={blockImg} alt="wifi" className="icon-img"/>
              <div style={{padding:"20px"}}>
                <h3>MAC/IP Address Blocker</h3>
                <ul>
                  <li>Block unauthorized devices</li>
                  <li>Prevent repeated suspicious connections</li>
                  <li>Enhance network access control</li>
                </ul>
              </div>
            </div>
            <p className="card-desc">
              This feature allows users to block suspicious MAC or IP addresses
              that are detected during Wi-Fi scanning. Blocked devices will be
              prevented from reconnecting to the network.
            </p>
            <button className="card-btn"><Link to="/blocker" className='no-underline'>Manage Block List</Link></button>
          </div>

          {/* Wi-Fi Scanner */}
          <div className="card yellow-card">
            <div className="card-header">
              {/* <div className="card-icon"> */}
                <img src={wifiImg} alt="wifi" className="icon-img"/>
              {/* </div> */}
              <div style={{padding:"20px"}}>
                <h3>Wi-Fi Scanner</h3>
                <ul>
                  <li>Scan nearby Wi-Fi networks</li>
                  <li>Detect suspicious access points</li>
                  <li>Collect network security details</li>
                </ul>
              </div>
            </div>
            <p className="card-desc">
              Scan nearby Wi-Fi networks to retrieve details such as SSID, BSSID,
              signal strength, and encryption type. This helps identify potentially
              unsafe or spoofed networks.            
              </p>
            <button className="card-btn"><Link to="/scanner" className='no-underline'>Scan Nearby Wi-Fi</Link></button>
          </div>

          {/* Wi-Fi List */}
          <div className="card green-card">
            <div className="card-header">
              {/* <div className="card-icon">📡</div> */}
              <img src={wifisecImg} alt="wifi" className="icon-img"/>
              <div style={{padding:"20px"}}>
                <h3>Verified Wi-Fi List</h3>
                <ul>
                  <li>View verified Wi-Fi networks</li>
                  <li>Identify trusted access points</li>
                  <li>Avoid fake or spoofed Wi-Fi</li>
                </ul>
              </div>
            </div>
            <p className="card-desc">
              View a list of Wi-Fi networks that have been verified by administrators.
              This helps users connect only to trusted networks and avoid
              potentially malicious access points.            
            </p>
            <button className="card-btn"><Link to="/verifiedList" className='no-underline'>View Verified Networks</Link></button>
          </div>
        </div>
      </section>
    </div>

    </>
  )
}

export default Account