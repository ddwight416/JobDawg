"use client";

import { createContext, useContext, useEffect, useState } from "react";

// Real authentication isn't required yet, so we simulate it with an
// isLoggedIn flag. It's saved to localStorage so it survives a page reload
// (e.g. when typing a URL straight into the browser during the demo).
const AuthContext = createContext(null);
const STORAGE_KEY = "jobdawg-isLoggedIn";

// authProvider wraps the app 
export function AuthProvider({ children }) {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  // false until localStorage has been read, so pages don't flash the
  // logged-out view on reload
  const [ready, setReady] = useState(false);

  // on mount, check if user is logged in
  useEffect(() => {
    setIsLoggedIn(localStorage.getItem(STORAGE_KEY) === "true");
    setReady(true);
  }, []);

  // login by setting isLoggedIn to true
  function login() {
    localStorage.setItem(STORAGE_KEY, "true");
    setIsLoggedIn(true);
  }

  // logout by setting isLoggedIn to false
  function logout() {
    localStorage.setItem(STORAGE_KEY, "false");
    setIsLoggedIn(false);
  }

  // provide the isLoggedIn state 
  return (
    <AuthContext.Provider value={{ isLoggedIn, ready, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

// Usage in any client component
export function useAuth() {
  const context = useContext(AuthContext);
 // if (!context) return new Error("useAuth must be used inside AuthProvider");
  return context;
}
