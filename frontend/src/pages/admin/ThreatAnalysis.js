import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { UserAuth } from '../../context/AuthContext';
import "../../styles/home.css";
import NavbarAdmin from '../../component/NavbarAdmin';
import { collection, query, orderBy, getDocs, doc, updateDoc, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../../firebase';

function ThreatAnalysis() {
    const { logOut, user } = UserAuth();
    const navigate = useNavigate();
    const [threat, setThreat] = useState([]);
    const [loading, setLoading] = useState(true);

    const handleSignOut = async () => {
        try {
            await logOut();
            navigate('/admin_login');
        } catch (error) {
            console.log(error);
        }
    }

    useEffect(() => {
        const fetchThreat = async () => {
            try {
                // Fetch from globalThreats sorted by newest
                const q = query(
                    collection(db, "globalThreats"),
                    orderBy("detected_at", "desc") // 
                );

                const snapshot = await getDocs(q);
                const threatData = snapshot.docs.map(doc => ({
                    id: doc.id,
                    ...doc.data()
                }));

                setThreat(threatData);
            } catch (error) {
                console.error("Error fetching threat analysis:", error);
            } finally {
                setLoading(false);
            }
        };

        fetchThreat();
    }, []);

    const updateThreatStatus = async (threatId, newStatus) => {
        try {
            const threatRef = doc(db, "globalThreats", threatId);

            await updateDoc(threatRef, {
                status: newStatus,
                reviewedBy: user.email,
                reviewedAt: serverTimestamp()
            });

            // Log admin action
            await addDoc(collection(db, "systemLogs"), {
                action: "threat_reviewed",
                threatId,
                newStatus,
                admin: user.email, // matched with SystemLogs.jsx
                timestamp: serverTimestamp()
            });

            // Update UI immediately
            setThreat(prev =>
                prev.map(t =>
                    t.id === threatId ? { ...t, status: newStatus } : t
                )
            );
        } catch (error) {
            console.error("Failed to update threat analysis:", error);
        }
    };

    return (
        <>
            <div className='w-[300px] m-auto'></div>
            <div className="homepage">
                <div className="header-section">
                    <h1>Threat Analysis Dashboard</h1>
                    <p>Global threat intelligence gathered from all scanners.</p>
                </div>

                <div className="scan-result-container">
                    {loading ? (
                        <p>Loading intelligence...</p>
                    ) : (
                        <table className="data-table">
                            <thead>
                                <tr>
                                    <th>No.</th>
                                    <th>SSID</th>
                                    <th>Attacker MAC</th>
                                    <th>Threat Type</th>
                                    <th>Severity</th>
                                    <th>Detected At</th>
                                    <th>Status</th>
                                    <th>Reviewed By</th>
                                    <th>Action</th>
                                </tr>
                            </thead>
                            <tbody>
                                {threat.map((item, index) => (
                                    <tr key={item.id}>
                                        <td>{index + 1}</td>
                                        <td>{item.ssid || "Unknown"}</td> 
                                        <td>{item.attacker_mac || "-"}</td>
                                        <td>{item.attack_type || "-"}</td>
                                        
                                        {/*  Severity Badge */}
                                        <td>
                                            <span className={`status-badge ${item.severity ? item.severity.toLowerCase() : "unknown"}`}>
                                                {item.severity || "Unknown"}
                                            </span>
                                        </td>

                                        <td>
                                            {item.detected_at?.toDate
                                                ? item.detected_at.toDate().toLocaleString()
                                                : "-"}
                                        </td>

                                        {/*  Status Badge (Pending/Resolved/False Positive) */}
                                        <td>
                                            <span 
                                                className="status-badge"
                                                style={{
                                                    backgroundColor: 
                                                        item.status === 'resolved' ? '#d4edda' : 
                                                        item.status === 'false_positive' ? '#fff3cd' : '#f8d7da',
                                                    color: 
                                                        item.status === 'resolved' ? '#155724' : 
                                                        item.status === 'false_positive' ? '#856404' : '#721c24'
                                                }}
                                            >
                                                {item.status ? item.status.replace('_', ' ') : "Pending"}
                                            </span>
                                        </td>

                                        <td>{item.reviewedBy || "-"}</td>

                                        {/* Action Dropdown */}
                                        <td>
                                            <select 
                                                className="action-select"
                                                onChange={(e) => updateThreatStatus(item.id, e.target.value)}
                                                defaultValue=""
                                                style={{padding: "5px"}}
                                            >
                                                <option value="" disabled>Review Action</option>
                                                <option value="resolved">Mark Resolved</option>
                                                <option value="false_positive">Mark False Positive</option>
                                                <option value="investigating">Investigating</option>
                                            </select>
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

export default ThreatAnalysis;