import React from 'react'
import { Link } from "react-router-dom";
import "../../styles/home.css";
import wifiImg from "../../assets/wifi.png";
import mblImg from "../../assets/responsive.png";

const Admin_Home = () => {
  return (
    <div className="homepage">
      {/* Navbar */}
      <nav className="navbar">
        <div className="logo"></div>
        <ul className="nav-links">
          <li><Link to="/" className="active">HOME</Link></li>
          <li><Link to="/login" className='no-underline'>LOGIN</Link></li>
          <li><Link to="/signup"><button className="signup-btn">SIGN UP</button></Link></li>
        </ul>
      </nav>

      {/* Hero Section */}
      <section className="hero">
        <h1>Administrator Home Page</h1>
        <div className="hero-subtext">
          <p>Lorem ipsum dolor sit amet, consectetur adipiscing elit.</p>
        </div>

        {/* Card Section */}
        <div className="card-section">
          {/* Mobile Version */}
          <div className="card pink-card">
            <div className="card-header">
              {/* <div className="card-icon"></div> */}
               <img src={mblImg} alt="wifi" className="icon-img"/>
              <div style={{padding:"20px"}}>
                <h3>Mobile Version</h3>
                <ul>
                  <li>Lorem ipsum dolor</li>
                  <li>sit consectetur</li>
                  <li>adipiscing elit</li>
                </ul>
              </div>
            </div>
            <p className="card-desc">
              Lorem ipsum dolor sit amet, consectetur adipiscing elit. Quisque at cursus enim. Ut at mi in nisl feugiat mattis eget non tortor.
            </p>
            <button className="card-btn">Download</button>
          </div>

          {/* Wi-Fi Scanner */}
          <div className="card yellow-card">
            <div className="card-header">
              {/* <div className="card-icon">📡</div> */}
              <img src={wifiImg} alt="wifi" className="icon-img"/>
              <div style={{padding:"20px"}}>
                <h3>Wi-Fi Scanner</h3>
                <ul>
                  <li>Lorem ipsum dolor</li>
                  <li>sit consectetur</li>
                  <li>adipiscing elit</li>
                </ul>
              </div>
            </div>
            <p className="card-desc">
              Lorem ipsum dolor sit amet, consectetur adipiscing elit. Quisque at cursus enim. Ut at mi in nisl feugiat mattis eget non tortor.
            </p>
            <button className="card-btn"><Link to="/scanner" className='no-underline'>Quick Scan</Link></button>
          </div>

          

        </div>
      </section>
    </div>
  );
};

export default Admin_Home