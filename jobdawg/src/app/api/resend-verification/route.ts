import { createHash, randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import connectMongoDB from "@/config/mongodb";
import User from "@/models/userSchema";
import { sendVerificationEmail } from "@/lib/email";

const genericMessage = "If an unverified account uses that email, a new verification link has been sent.";

export async function POST(request: NextRequest) {
  // Read and normalize the email address from the request.
  let email = "";
  try {
    const body = (await request.json()) as { email?: unknown };
    email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  } catch {
    return NextResponse.json({ message: "Request body must be JSON." }, { status: 400 });
  }

  // Reject malformed email addresses before looking up an account.
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ message: "Enter a valid email address." }, { status: 400 });
  }

  try {
    await connectMongoDB();
    // Only resend links for accounts that have not been verified.
    const user = await User.findOne({ email, emailVerified: false });
    if (user) {
      // Store a hash of a fresh token and expire it after 24 hours.
      const token = randomBytes(32).toString("hex");
      user.emailVerificationTokenHash = createHash("sha256").update(token).digest("hex");
      user.emailVerificationExpires = new Date(Date.now() + 24 * 60 * 60 * 1000);
      await user.save();
      await sendVerificationEmail(user.email, user.username, token);
    }
    return NextResponse.json({ message: genericMessage });
  } catch (error) {
    console.error("POST /api/resend-verification failed:", error);
    return NextResponse.json({ message: "Could not send a verification email. Please try again." }, { status: 500 });
  }
}
