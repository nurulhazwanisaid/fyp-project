import {React, useEffect, useState} from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { UserAuth } from '../../context/AuthContext';
import "../../styles/home.css";
import NavbarAdmin from '../../component/NavbarAdmin';
import { collection, 
          query, 
          orderBy,
          getDocs
        } from 'firebase/firestore';
import { db } from '../../firebase';

function SystemLogs() {
    const {logOut, user} = UserAuth();
    const navigate = useNavigate();
    const [loading, setLoading] = useState(true);
    const [logs, setLogs] = useState([]);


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
        const fetchLogs = async () => {
            try {
                const q = query (
                    collection (db, "systemLogs"),
                    orderBy("timestamp", "desc")
                );

                const snapshot = await getDocs(q);
                const logsData = snapshot.docs.map(doc => ({
                    id:doc.id,
                    ...doc.data()
                }));

                setLogs(logsData);
            } catch (error) {
                console.error("Error fetching system logs:", error);
            } finally {
                setLoading(false);
            }
        };

        fetchLogs();
    }, []);

return (
      <><div className='w-[300px] m-auto'></div>
       
        <div className="homepage">

      <div className="header-section">
        <h1>System Logs</h1>
        <p>Administrative actions and system activities</p>
        </div>
        <div className="scan-result-container">
        {loading ? (
          <p>Loading system logs...</p>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>No.</th>
                <th>Action</th>
                <th>Details</th>
                <th>Perfomed by</th>
                <th>Timestamp</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((item, index) => (
                <tr key={item.id}>
                  <td>{index + 1}</td>
                  <td>{item.action || "-"}</td>
                    <td>
                      {item.newStatus
                        ? `Status changed to ${item.newStatus}`
                        : item.details || "-"}
                    </td>
                    <td>{item.admin || "-"}</td>
                  <td>
                    {item.timestamp?.toDate
                      ? item.timestamp.toDate().toLocaleString()
                      : "-"}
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

export default SystemLogs