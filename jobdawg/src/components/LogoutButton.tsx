"use client";

import { useState } from "react";
import { doLogout } from "@/actions";

/** Logs the user out */

// calls the server action doLogout which ends in a redirect to the login page
export default function LogoutButton({
  className = "",
  onLoggedOut,
}: {
  className?: string;
  onLoggedOut?: () => void; // lets the mobile menu close
}) {
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  // handles the logout click
  async function handleLogout() {
    // show signing out while we wait
    setIsLoggingOut(true);
    onLoggedOut?.();
    try {
      // await the server action which ends in a redirect
      await doLogout();
    } catch (error) {
      // next handles its own redirect error so anything here is a real fail
      console.error("Logout failed:", error);
      setIsLoggingOut(false);
    } // catch
  } // handleLogout

  return (
    <button
      type="button"
      onClick={handleLogout}
      disabled={isLoggingOut}
      className={`rounded-full bg-dawg px-5 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-dawg-dark disabled:opacity-60 ${className}`}
    >
      {isLoggingOut ? "Signing out…" : "Log out"}
    </button>
  );
} // LogoutButton
