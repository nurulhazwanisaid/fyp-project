import { useContext, createContext, useEffect, useState } from "react";
import { 
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    GoogleAuthProvider, 
    signInWithPopup, 
    signOut, 
    onAuthStateChanged, 
    getRedirectResult } from "firebase/auth";
import { auth } from '../firebase';

const AuthContext = createContext()

export const AuthContextProvider = ({children}) => {
    const [user, setUser] = useState(null);

    // Create user account
    const createUser = (email, password) => {
    return createUserWithEmailAndPassword(auth, email, password);
  };

    // Log in using email   
   const signIn = (email, password) =>  {
    return signInWithEmailAndPassword(auth, email, password)
   }
    
    // Log in using Google
    const googleSignIn = () => {
        const provider = new GoogleAuthProvider();
        signInWithPopup(auth, provider);
    };

    const logOut = () => signOut(auth);
   

    useEffect(()=> {
        // Handle redirect result after sign in using google redirect method
        getRedirectResult(auth)
            .then((result) => {
                if (result?.user) {
                    setUser(result.user);
                    console.log("Redirect Login Success:", result.user);
                    }
                })
                .catch((error) => {
                    console.error("Redirect Login Error:", error);
                });
        
        const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
            setUser(currentUser);
            console.log('User',currentUser)
        });
                
        return () => {
            unsubscribe();
        }
        }, []);

    return (
        <AuthContext.Provider value={{createUser, signIn, googleSignIn, logOut, user}}>
            {children}
        </AuthContext.Provider>
    )
}

export const UserAuth =() => {
    return useContext(AuthContext)
}