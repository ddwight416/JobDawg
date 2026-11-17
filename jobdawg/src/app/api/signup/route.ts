import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import connectMongoDB from "@/config/mongodb";
import User from "@/models/userSchema";
// utilized for email verification link
import { createHash, randomBytes } from "node:crypto";
import { sendVerificationEmail } from "@/lib/email";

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

    const existing = await User.findOne({ email });
    if (existing?.emailVerified) {
      return NextResponse.json(
        { message: "An account with that email already exists. Try logging in." },
        { status: 409 }
      );
    }

    const token = randomBytes(32).toString("hex");
    const tokenHash = createHash("sha256").update(token).digest("hex");
    const expires = new Date(Date.now() + 24 * 60 * 60 * 1000);

    const account = existing ?? await User.create({
      username: user,
      email,
      password: await bcrypt.hash(pass, SALT_ROUNDS),
      emailVerified: false,
    });
    account.emailVerificationTokenHash = tokenHash;
    account.emailVerificationExpires = expires;
    await account.save();
    try {
      await sendVerificationEmail(email, user, token);
    } catch (error) {
      console.error("Signup verification email failed:", error);
      return NextResponse.json(
        { message: "Your account was saved, but the email could not be sent. Request a new link below." },
        { status: 503 }
      );
    }

    return NextResponse.json(
      {
        message: "Check your email for a verification link. The link expires in 24 hours.",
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
