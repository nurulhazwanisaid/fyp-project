import React, { useEffect, useState } from 'react'
// import {GoogleButton} from 'react-google-button'
import { UserAuth } from '../../context/AuthContext';
import { Link, useNavigate } from 'react-router-dom';
import "../../styles/login.css";

function Admin_Login() {

    // Email sign in function
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const navigate = useNavigate();
    const { signInAdmin } = UserAuth();

    const handleSubmit = async (e) => {
    e.preventDefault();
    setError('')
    try {
      await signInAdmin(email, password)
      navigate('/admin_account')
    } catch (e) {
      setError(e.message)
      console.log(e.message)
    }
  };

    // // Google sign in function
    const {user}  = UserAuth();
    //  const navigate = useNavigate();

    // const handleGoogleSignIn = async () => {
    //     try {
    //         await googleSignIn();
    //         console.log("Google sign-in success");
    //     } catch (error) {
    //         console.log("Sign-in error:", error);
    //     }     
    // };

    useEffect(() => {
        if(user != null) {
            navigate('/admin_account')
            console.log("Current user:", user);
        }
    }, [user, navigate]);

  return (
    <div>
         <div className="login-container">
      <div className="login-left">
        <h2 className="logo">LOGO</h2>
        <div className="login-box">
          <h3>Admin Login</h3>
          <p>Lorem ipsum dolor sit amet, consectetur adipiscing elit. Quisque at cursus enim.</p>

          <form onSubmit={handleSubmit}>
        {/* Email sign in input field */}
            <label>Email</label>
            <input onChange={(e) => setEmail(e.target.value)} type="email" placeholder="Enter your email" />

            <label>Password</label>
            <input onChange={(e) => setPassword(e.target.value)} type="password" placeholder="Enter your password" />

            <div className="forgot-password">
              <a href="#">Forgot Password?</a>
            </div>

            <button type="submit" className="btn-login">Login</button>

            {/* <div className="divider">
                <span>OR</span>
            </div> */}
            {/* Google sign in button */}
             {/* <button type="button" className="btn-google" onClick={handleGoogleSignIn}>
                <img src="https://www.svgrepo.com/show/475656/google-color.svg" alt="Google logo" />
                Sign in with Google
            </button>*/}

            <p className="signup-text">
              Create Admin Account<Link to={'/Admin_Signup'}>Sign Up</Link>
            </p> 


          </form>
        </div>
      </div>

      <div className="login-right">
        <div className="text-box">
          <h2>Lorem ipsum dolor sit amet, consectetur adipiscing elit.</h2>
          <p>
            Quisque at cursus enim. Lorem ipsum dolor sit amet, consectetur adipiscing elit. 
            Quisque at cursus enim.
          </p>
        </div>
      </div>
    </div> 
    </div>
  );
};

export default Admin_Login