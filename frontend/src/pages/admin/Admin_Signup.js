import React, { useEffect, useState } from 'react'
// import {GoogleButton} from 'react-google-button'
import { UserAuth } from '../../context/AuthContext';
import { Link, useNavigate } from 'react-router-dom';
import "../../styles/login.css";

function Admin_Signup() {

        // Email sign up function
        const [username, setUsername] = useState('');
        const [email, setEmail] = useState('');
        const [password, setPassword] = useState('');
        const [error, setError] = useState('');
        const { createAdmin } = UserAuth();
        const navigate = useNavigate();

        const handleSubmit = async (e) => {
            e.preventDefault();
            setError('');
            try {
                await createAdmin(username, email, password);
                navigate('/admin_account');
            } catch (e) {
                setError(e.message);
                console.log(e.message);
            }
        };

        // Google sign up function
        const { user } = UserAuth();
        // const navigate = useNavigate();
        // const handleGoogleSignIn = async () => {
        //     try {
        //         await googleSignIn();
        //     } catch (error) {
        //         console.log(error);
        //     }
        // };

        useEffect(() => {
            if (user != null) {
                navigate('/admin_account');
            }
        }, [user]);

        return (
            <div>
                <div className="login-container">
                    <div className="login-left">
                        <h2 className="logo">LOGO</h2>
                        <div className="login-box">
                            <h3>Administrator Sign Up.</h3>
                            <p>Lorem ipsum dolor sit amet, consectetur adipiscing elit. Quisque at cursus enim.</p>

                            <form onSubmit={handleSubmit}>
                                <label>Username</label>
                                <input onChange={(e) => setUsername(e.target.value)} type="text" placeholder="Enter your username" />

                                <label>Email</label>
                                <input onChange={(e) => setEmail(e.target.value)} type="email" placeholder="Enter your email" />

                                <label>Password</label>
                                <input onChange={(e) => setPassword(e.target.value)} type="password" placeholder="Enter your password" />

                                <button type="submit" className="btn-login">Sign Up</button>

                                {/* <div className="divider">
                                    <span>OR</span>
                                </div>

                                <button type="button" className="btn-google" onClick={handleGoogleSignIn}>
                                    <img src="https://www.svgrepo.com/show/475656/google-color.svg" alt="Google logo" />
                                    Sign up with Google
                                </button> */}

                                <p className="signup-text">
                                    Already have an account? <Link to={'/Admin_Login'}>Log In</Link>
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

export default Admin_Signup;