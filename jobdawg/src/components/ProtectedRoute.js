"use client";



import { useAuth } from "./AuthContext";
import AccessRequired from "./AccessRequired";

export default function ProtectedRoute({ children }) {
  const { isLoggedIn, ready } = useAuth();

  if (!ready) {
    return <p className="py-20 text-center text-neutral-500">Loading…</p>;
  }

  //login requirement for adding jobs and opportunities
  if (!isLoggedIn) {
    return <AccessRequired />;
  }

  return children;
}