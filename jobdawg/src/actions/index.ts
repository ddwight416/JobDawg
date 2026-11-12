"use server";

import { AuthError } from "next-auth";
import { signIn, signOut } from "@/auth";

/** Server actions for logging in & out */

//  runs these on the server even tho client components call them
export interface LoginResult {
  success: boolean;
  error?: string;
} // LoginResult

/** Logs in w the form data from LoginForm */
export async function doCredentialLogin(formData: FormData): Promise<LoginResult> {
  
  // pull the fields from the form
  const email = formData.get("email") as string | null;
  const password = formData.get("password") as string | null;

  // quick check before nextauth
  if (!email || !password) {
    return { success: false, error: "Please enter your email and password." };
  } // if

  try {
    // runs authorize() in auth.ts, redirect false so the form handles it
    await signIn("credentials", { email, password, redirect: false });

    // cookie is set
    return { success: true };
  } catch (error) {
    // bad login throws an AuthError, no session made
    if (error instanceof AuthError) {
      return { success: false, error: "Invalid email or password." };
    } // if
    // anything else is a real bug
    throw error;
  } // catch
} // doCredentialLogin

/** Deletes the cookie & goes to the splash page */
export async function doLogout(): Promise<void> {
  await signOut({ redirectTo: "/" });
} // doLogout
