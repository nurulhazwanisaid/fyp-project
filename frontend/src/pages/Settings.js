import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { UserAuth } from '../context/AuthContext';
import { collection, getDocs } from "firebase/firestore";
import { db } from "../firebase";
import "../styles/home.css";
import "../styles/table.css";
import { subscribeToNotifications } from './Notifications';


function Settings() {
   const { logOut } = UserAuth();
          const navigate = useNavigate();
          const [loading, setLoading] = useState(true);
          const [userList, setUserList] = useState([]);
          
      
          const handleSignOut = async () => {
          try {
              await logOut();
              navigate('/');
              console.log('You are logged out');
          } catch (error) {
              console.log(error);
          }
          };
  
      useEffect (() => {
              const fetchUserList = async () => {
                try {
                  const querySnapshot = await getDocs(collection(db, "users"));
                  const list = querySnapshot.docs.map((doc) => ({
                      id: doc.id,
                      ...doc.data()
                  }));
                  setUserList(list);
                } catch (err) {
                  console.error("Failed to fetch user info:", err);
                } finally {
                  setLoading(false);
                }
              };
          
              fetchUserList();
              }, []);

      const handleEnableNotifications = async () => {
      // Request permission first
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        alert("Notification permission denied.");
        return;
      }

      // Then subscribe
      await subscribeToNotifications();
    };
              
  return (
    <>
      <div className="w-[300px] m-auto"></div>
      <div className="homepage">
        {/* Navbar */}
        {/* <Navbar handleSignOut={handleSignOut}/> */}
      </div>

      <div className="header-section">
        <h1>General Account Settings</h1>
        <p>View all your account details.</p>
      </div>
      <div className="scan-result-container">
        <h2>Enable Notifications</h2>
        <button onClick={handleEnableNotifications}>Enable Notifications</button>
      </div>
     </>
  )
}

export default Settings