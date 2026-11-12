import { NextRequest, NextResponse } from "next/server";
import connectMongoDB from "@/config/mongodb";
import User from "@/models/userSchema";
import { buildVerificationLink, createVerificationToken, sendVerificationEmail } from "@/lib/email";

/** POST /api/verify-email/resend sends a fresh verification link */

// wait this long between emails to the same account
const RESEND_COOLDOWN_MS = 60 * 1000;

// same answer whether or not the account exists so this can't be used to find emails
const GENERIC_MESSAGE =
  "If that account still needs verifying, a new link is on its way. Check your inbox.";

// post function to resend a verification email to the given address
export async function POST(request: NextRequest) {
  // read the body
  let body: { email?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: "Request body must be JSON." }, { status: 400 });
  } // try

  // inputted email must be a string
  const email = String(body.email ?? "").trim().toLowerCase();
  if (!email) {
    return NextResponse.json({ message: "Please enter your email." }, { status: 400 });
  } // if

  // connect & then run the query
  try {
    await connectMongoDB();
    const user = await User.findOne({ email });

    // nothing to do for missing or already verified accounts
    if (!user || user.emailVerified !== false) {
      return NextResponse.json({ message: GENERIC_MESSAGE }, { status: 200 });
    } // if

    // too soon since the last one
    const lastSent = user.verificationEmailSentAt?.getTime() ?? 0;
    if (Date.now() - lastSent < RESEND_COOLDOWN_MS) {
      return NextResponse.json(
        { message: "We just sent one. Please wait a minute before asking again." },
        { status: 429 }
      );
    } // if

    // new token replaces the old one so old links stop working
    const { token, hash, expires } = createVerificationToken();
    user.verificationTokenHash = hash;
    user.verificationTokenExpires = expires;
    user.verificationEmailSentAt = new Date();
    await user.save();

    const link = buildVerificationLink(request.nextUrl.origin, token);
    const { sent } = await sendVerificationEmail({ username: user.username, email, link });
    if (!sent) {
      return NextResponse.json(
        { message: "We couldn't send the email right now. Please try again later." },
        { status: 502 }
      );
    } // if

    return NextResponse.json({ message: GENERIC_MESSAGE }, { status: 200 });
  } catch (error) {
    console.error("POST /api/verify-email/resend failed:", error);
    return NextResponse.json({ message: "Could not resend the email." }, { status: 500 });
  } // catch
} // POST
