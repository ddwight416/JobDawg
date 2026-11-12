import Link from "next/link";
import connectMongoDB from "@/config/mongodb";
import User from "@/models/userSchema";
import { hashToken } from "@/lib/email";
import ResendVerification from "@/components/ResendVerification";

// never cache, every visit checks the token
export const dynamic = "force-dynamic";

/** Two jobs: "check your inbox" after signup, and checking the link from the email */
export default async function VerifyEmailPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string; email?: string; sent?: string }>;
}) {
  const { token, email, sent } = await searchParams;

  // no token means they just signed up
  if (!token) {
    return (
      <Card>
        <p className="text-4xl" aria-hidden>
          &#9993;
        </p>
        <h1 className="mt-3 text-2xl font-bold">Check your inbox</h1>
        <p className="mt-3 text-neutral-600">
          {sent === "0"
            ? "Your account was created, but we couldn't send the verification email. Use the button below to try again."
            : <>We sent a verification link{email ? <> for <span className="font-semibold text-ink">{email}</span></> : null}. Click it to activate your account, then log in.</>}
        </p>
        <p className="mt-2 text-sm text-neutral-500">The link expires in 24 hours.</p>
        <ResendVerification initialEmail={email ?? ""} showEmailInput={!email} />
        <p className="mt-6 text-sm text-neutral-600">
          Already verified?{" "}
          <Link href="/login" className="font-semibold text-dawg hover:underline">
            Log in
          </Link>
        </p>
      </Card>
    );
  } // if

  // check the token from the link
  const result = await verifyToken(token);

  if (result.ok) {
    return (
      <Card>
        <p className="text-4xl text-green-600" aria-hidden>
          &#10003;
        </p>
        <h1 className="mt-3 text-2xl font-bold">Email verified!</h1>
        <p className="mt-3 text-neutral-600">
          Your JobDawg account is ready. Log in and we&rsquo;ll ask a few quick questions to curate jobs for you.
        </p>
        <Link
          href={`/login?verified=1&email=${encodeURIComponent(result.email)}`}
          className="mt-7 inline-block rounded-full bg-dawg px-8 py-3 font-semibold text-white hover:bg-dawg-dark"
        >
          Log in
        </Link>
      </Card>
    );
  } // if

  return (
    <Card>
      <h1 className="text-2xl font-bold">This link didn&rsquo;t work</h1>
      <p className="mt-3 text-neutral-600">{result.message}</p>
      <ResendVerification />
    </Card>
  );
} // VerifyEmailPage

// finds the user w this token, marks them verified & clears the token
async function verifyToken(
  token: string
): Promise<{ ok: true; email: string } | { ok: false; message: string }> {
  try {
    await connectMongoDB();
    const user = await User.findOne({ verificationTokenHash: hashToken(token) });

    if (!user) {
      return {
        ok: false,
        message: "It may have already been used or replaced by a newer link. If you already verified, just log in.",
      };
    } // if

    if (!user.verificationTokenExpires || user.verificationTokenExpires.getTime() < Date.now()) {
      return { ok: false, message: "The link expired. Enter your email to get a new one." };
    } // if

    // mark them verified & clear the token so it can't be reused
    user.emailVerified = true;
    user.verificationTokenHash = null;
    user.verificationTokenExpires = null;
    await user.save();
    return { ok: true, email: user.email };
  } catch (error) {
    console.error("Verifying email failed:", error);
    return { ok: false, message: "Something went wrong on our end. Please try the link again." };
  } // catch
} // verifyToken

// the centered white card every state uses
function Card({ children }: { children: React.ReactNode }) {
  return (
    <section className="flex min-h-[calc(100vh-4rem)] items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-black/5 bg-white p-8 text-center shadow-sm">
        {children}
      </div>
    </section>
  );
} // Card
