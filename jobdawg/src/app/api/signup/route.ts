import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import connectMongoDB from "@/config/mongodb";
import User from "@/models/userSchema";
import { buildVerificationLink, createVerificationToken, sendVerificationEmail } from "@/lib/email";

/** Handles the creation of new user accounts. */

// constants for validation
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// # of rounds of salt when hashing
const SALT_ROUNDS = 10; 

// POST /api/signup create a new user account
export async function POST(request: NextRequest) {
  
  // read the body text and ensure it's JSON otherwise throw a 400 error
  let body: { username?: unknown; email?: unknown; password?: unknown };
  
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: "Request body must be JSON." }, { status: 400 });
  } // try

  // extract the fields and convert them to strings
  const user = String(body.username ?? "").trim();
  const email = String(body.email ?? "").trim().toLowerCase();
  const pass = String(body.password ?? "");

  // validate every field and collect errors
  const errors: string[] = [];
  if (user.length < 2) errors.push("Username must be at least 2 characters.");
  if (user.length > 40) errors.push("Username must be 40 characters or less.");
  if (!EMAIL_PATTERN.test(email)) errors.push("Please enter a valid email address.");
  if (pass.length < 6) errors.push("Password must be at least 6 characters.");
  if (errors.length > 0) {
    return NextResponse.json({ message: errors[0], errors }, { status: 400 });
  } // if

  try {

    // connect to the db
    await connectMongoDB();

    // don't allow duplicate emails 
    const existing = await User.findOne({ email });
    
    // error check
    if (existing) {
      return NextResponse.json(
        { message: "An account with that email already exists. Try logging in." },
        { status: 409 }
      );
    } // if

    // hash using bcrypt which results in a str
    const hashedPassword = await bcrypt.hash(pass, SALT_ROUNDS);

    // token for the verify link, only the hash is saved
    const { token, hash, expires } = createVerificationToken();

    // save the new user as unverified and resolve the promise to the new user document
    const newUser = await User.create({
      username: user,
      email,
      password: hashedPassword,
      emailVerified: false,
      verificationTokenHash: hash,
      verificationTokenExpires: expires,
      verificationEmailSentAt: new Date(),
    });

    // send the verify email thru resend, the account still exists if this fails so they can resend
    const link = buildVerificationLink(request.nextUrl.origin, token);
    const { sent } = await sendVerificationEmail({ username: newUser.username, email, link });

    // 201 is created and returns the new user id
    return NextResponse.json(
      {
        // success message and the new user info
        message: sent
          ? "Account created. Check your email for a verification link."
          : "Account created, but we couldn't send the verification email. Try resending it.",
        emailSent: sent,
        user: { id: newUser._id.toString(), username: newUser.username, email: newUser.email },
      },
      { status: 201 }
    ); // return
  } catch (error) {
    // two signups w the same email at once can slip past the check, unique index catches it (11000)
    if ((error as { code?: number }).code === 11000) {
      return NextResponse.json(
        { message: "An account with that email already exists. Try logging in." },
        { status: 409 }
      );
    } // if
    console.error("POST /api/signup failed:", error);
    return NextResponse.json({ message: "Could not create the account." }, { status: 500 });
  } // catch
} // POST
