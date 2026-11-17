"use server";

import { AuthError, CredentialsSignin } from "next-auth";
import { signIn, signOut } from "@/auth";
import connectMongoDB from "@/config/mongodb";
import User from "@/models/userSchema";

/** Server actions for logging in & out */

//  runs these on the server even tho client components call them
export interface LoginResult {
  success: boolean;
  error?: string;
  needsOnboarding?: boolean; // logged in but hasn't done the questionnaire yet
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

  // next-auth handles the cookie & session
  try {
    // runs authorize() in auth.ts, redirect false so the form handles it
    await signIn("credentials", { email, password, redirect: false });
  } catch (error) {
    
    // bad login throws an AuthError, no session made
    if (error instanceof AuthError) {
      if (error instanceof CredentialsSignin && error.code === "email_not_verified") {
        return { success: false, error: "Verify your email before signing in." };
      }
      
      return { success: false, error: "Invalid email or password." };
    } // if
    // anything else is a real bug
    throw error;
  } // catch

  // cookie is set, send new users to the questionnaire
  return { success: true, needsOnboarding: !(await hasPreferences(email)) };
} // doCredentialLogin

// true once they've filled out the questionnaire
async function hasPreferences(email: string): Promise<boolean> {
  try {
    await connectMongoDB();
    const user = await User.findOne({ email: email.toLowerCase().trim() })
      .select("preferences.completedAt")
      .lean();
    return Boolean(user?.preferences?.completedAt);
  } catch (error) {
    // don't block the login over this, the homepage will prompt them anyway
    console.error("Checking preferences failed:", error);
    return true;
  } // catch
} // hasPreferences

/** Deletes the cookie & goes to the splash page */
export async function doLogout(): Promise<void> {
  await signOut({ redirectTo: "/" });
} // doLogout
