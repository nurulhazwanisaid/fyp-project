import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { UserAuth } from '../context/AuthContext';
import { collection, query, orderBy, getDocs } from "firebase/firestore";
import { db } from "../firebase";
import "../styles/home.css";
import "../styles/table.css";
import Navbar from '../component/Navbar';

function VerifiedWifi() {
    const { logOut } = UserAuth();
    const navigate = useNavigate();
    const [loading, setLoading] = useState(true);
    const [wifiList, setWifiList] = useState([]);

    const handleSignOut = async () => {
        try {
            await logOut();
            navigate('/');
        } catch (error) {
            console.log(error);
        }
    };

    useEffect(() => {
    const fetchVerifiedWifi = async () => {
        try {
            // This query only returns documents where 'verifiedAt' EXISTS
            const q = query(
                collection(db, "globalWifiList"),
                orderBy("verifiedAt", "desc")
            );

            const querySnapshot = await getDocs(q);
            const list = querySnapshot.docs
                .map((doc) => ({
                    id: doc.id,
                    ...doc.data()
                }))
                // Oonly show 'verified' status to users
                .filter(item => item.status === 'verified'); 

            setWifiList(list);
        } catch (err) {
            console.error("Directory fetch failed:", err);
        } finally {
            setLoading(false);
        }
    };
    fetchVerifiedWifi();
}, []);

    return (
        <>
            <div className="w-[300px] m-auto"></div>
            <div className="homepage">
                {/* Navbar <Navbar handleSignOut={handleSignOut}/> */}
            

            <div className="header-section">
                <h1>Official Wi-Fi Directory</h1>
                <p>Networks that have been reviewed by our security administrators.</p>
            </div>

            <div className="scan-result-container">
                {loading ? (
                    <p>Loading directory...</p>
                ) : wifiList.length === 0 ? (
                    <p>No verified networks found yet.</p>
                ) : (
                    <table className="data-table">
                        <thead>
                            <tr>
                                <th>No.</th>
                                <th>SSID</th>
                                <th>BSSID</th>
                                <th>Encryption</th>
                                <th>Verdict</th> 
                                <th>Verified On</th>
                            </tr>
                        </thead>

                        <tbody>
                            {wifiList.map((item, index) => (
                                <tr key={item.id}>
                                    <td>{index + 1}</td>
                                    <td>{item.ssid || 'Unknown'}</td>
                                    <td>{item.bssid || 'Unknown'}</td>
                                    <td>{item.encryption || 'Open'}</td>
                                    
                                    {/* Visual Badge Logic */}
                                    <td>
                                        <span 
                                            className="status-badge"
                                            style={{
                                                backgroundColor: item.status === 'verified' ? '#d4edda' : '#f8d7da',
                                                color: item.status === 'verified' ? '#155724' : '#721c24',
                                                padding: '5px 10px',
                                                borderRadius: '15px',
                                                fontWeight: 'bold',
                                                textTransform: 'capitalize'
                                            }}
                                        >
                                            {item.status === 'verified' ? '✅ Safe' : '❌ Suspicious'}
                                        </span>
                                    </td>

                                    {/* Timestamp Formatting */}
                                    <td>
                                        {item.verifiedAt?.toDate 
                                            ? item.verifiedAt.toDate().toLocaleDateString() 
                                            : 'N/A'}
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

export default VerifiedWifi;