"use server";

import { AuthError } from "next-auth";
import bcrypt from "bcryptjs";
import { signIn, signOut } from "@/auth";
import connectMongoDB from "@/config/mongodb";
import User from "@/models/userSchema";

/** Server actions for logging in & out */

//  runs these on the server even tho client components call them
export interface LoginResult {
  success: boolean;
  error?: string;
  needsVerification?: boolean; // right password but they haven't clicked the email link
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
      
      // authorize() also says no for unverified emails, tell them why (only if the password was right)
      if (await isUnverifiedWithCorrectPassword(email, password)) {
        return {
          success: false,
          needsVerification: true,
          error: "Please verify your email before logging in. Check your inbox for the link.",
        };
      } // if
      return { success: false, error: "Invalid email or password." };
    } // if
    // anything else is a real bug
    throw error;
  } // catch

  // cookie is set, send new users to the questionnaire
  return { success: true, needsOnboarding: !(await hasPreferences(email)) };
} // doCredentialLogin

// true when the account exists, the password matches & the email isn't verified yet
async function isUnverifiedWithCorrectPassword(email: string, password: string): Promise<boolean> {
  try {
    await connectMongoDB();
    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user || user.emailVerified !== false) return false;
    return await bcrypt.compare(password, user.password);
  } catch (error) {
    console.error("Checking verification status failed:", error);
    return false;
  } // catch
} // isUnverifiedWithCorrectPassword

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
