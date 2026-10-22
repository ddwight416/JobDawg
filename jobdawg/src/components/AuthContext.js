"use client";

import { createContext, useContext, useEffect, useState } from "react";

// Real authentication isn't required yet, so we simulate it with an
// isLoggedIn flag. It's saved to localStorage so it survives a page reload
// (e.g. when typing a URL straight into the browser during the demo).
const AuthContext = createContext(null);
const STORAGE_KEY = "jobdawg-isLoggedIn";

export function AuthProvider({ children }) {
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  useEffect(() => {
    setIsLoggedIn(localStorage.getItem(STORAGE_KEY) === "true");
  }, []);

  function login() {
    localStorage.setItem(STORAGE_KEY, "true");
    setIsLoggedIn(true);
  }

  function logout() {
    localStorage.setItem(STORAGE_KEY, "false");
    setIsLoggedIn(false);
  }

  return (
    <AuthContext.Provider value={{ isLoggedIn, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

// Usage in any client component: const { isLoggedIn, login, logout } = useAuth();
export function useAuth() {
  return useContext(AuthContext);
}
