import React from "react";
import { NavLink, Link } from "react-router-dom";
import { UserAuth } from "../context/AuthContext";
import "../styles/navbar.css";

const Navbar = () => {
    const {logOut} = UserAuth();

    const handleSignOut = async () => {
        try {
            await logOut()
        } catch (error) {
            console.log(error)
        }
    }

    return (
        <div>
        {/* Navbar */}
            <nav className="navbar">
            <div className="logo"></div>
            <ul className="nav-links">
                <li>
                    <NavLink to="/" className={({ isActive }) => isActive ? "nav-item active" : "nav-item"}>
                        HOME
                    </NavLink>
                </li>
                <li>
                    <NavLink to="/account" className={({ isActive }) => isActive ? "nav-item active" : "nav-item"}>
                        SERVICES
                    </NavLink>
                </li>
                <li className='dropdown-parent'>
                    <NavLink to="/logs" className={({ isActive }) => isActive ? "nav-item active" : "nav-item"}>
                        LOGS
                    </NavLink>
                        <ul className='dropdown'>
                            <li><Link to="/logs" className='no-underline'>SCAN RESULTS</Link></li>
                            <li><Link to="/threatLogs" className='no-underline'>THREAT LOGS</Link></li>
                        </ul>
                </li>
                <li>
                    <NavLink to="/settings" className={({ isActive }) => isActive ? "nav-item active" : "nav-item"}>
                        SETTINGS
                    </NavLink>
                </li>
                <li><button onClick={handleSignOut} className="signup-btn">LOGOUT</button></li>
            </ul>
            </nav>
        </div>
    )
}

export default Navbar