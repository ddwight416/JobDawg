import { createHash } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import connectMongoDB from "@/config/mongodb";
import User from "@/models/userSchema";

export async function POST(request: NextRequest) {
  // Read the verification token from the request body.
  let token: string;
  try {
    const body = (await request.json()) as { token?: unknown };
    token = typeof body.token === "string" ? body.token : "";
  } catch {
    return NextResponse.json({ message: "Invalid verification request." }, { status: 400 });
  }

  // Verification tokens are 64-character hexadecimal strings.
  if (!/^[a-f\d]{64}$/i.test(token)) {
    return NextResponse.json({ message: "This verification link is invalid." }, { status: 400 });
  }

  try {
    await connectMongoDB();
    // Hash the token to find the matching, unexpired account record.
    const tokenHash = createHash("sha256").update(token).digest("hex");
    const user = await User.findOne({
      emailVerificationTokenHash: tokenHash,
      emailVerificationExpires: { $gt: new Date() },
    });

    if (!user) {
      return NextResponse.json(
        { message: "This verification link is invalid or expired. Request a new one." },
        { status: 400 }
      );
    }

    // Mark the account verified and clear the one-time token.
    user.emailVerified = true;
    user.emailVerificationTokenHash = null;
    user.emailVerificationExpires = null;
    await user.save();

    return NextResponse.json({ message: "Your email is verified. You can log in now." });
  } catch (error) {
    console.error("POST /api/verify-email failed:", error);
    return NextResponse.json({ message: "Could not verify your email. Please try again." }, { status: 500 });
  }
}
