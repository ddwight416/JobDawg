import crypto from "crypto";
import { Resend } from "resend";

/** Email verification helpers, sends thru Resend */

// links last a day
const TOKEN_TTL_MS = 24 * 60 * 60 * 1000;

// sha256 so the db never holds a usable token
export function hashToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
} // hashToken

// makes a random token, its hash & when it expires
export function createVerificationToken(): { token: string; hash: string; expires: Date } {
  const token = crypto.randomBytes(32).toString("hex");
  return { token, hash: hashToken(token), expires: new Date(Date.now() + TOKEN_TTL_MS) };
} // createVerificationToken

// the full link that goes in the email
export function buildVerificationLink(origin: string, token: string): string {
  const base = (process.env.APP_URL || origin).replace(/\/$/, "");
  return `${base}/verify-email?token=${encodeURIComponent(token)}`;
} // buildVerificationLink

// keeps user text from breaking the email html
function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);
} // escapeHtml

/** Sends the verify your email message */
// VERIFICATION_EMAIL_TO sends every verification to one inbox, Resend's test sender
// (onboarding@resend.dev) can only deliver to the address that owns the Resend account
export async function sendVerificationEmail({
  username,
  email,
  link,
}: {
  username: string;
  email: string;
  link: string;
}): Promise<{ sent: boolean; error?: string }> {
  const apiKey = process.env.RESEND_API_KEY;
  const to = process.env.VERIFICATION_EMAIL_TO || email;
  const from = process.env.RESEND_FROM || "JobDawg <onboarding@resend.dev>";

  // no key, log the link so you can still verify locally
  if (!apiKey) {
    console.warn(`RESEND_API_KEY is not set. Verification link for ${email}: ${link}`);
    return { sent: false, error: "Email is not configured on the server." };
  } // if

  // no from, log the link so you can still verify locally
  const name = escapeHtml(username);
  const forEmail = escapeHtml(email);

  // send the email thru Resend
  try {
    const resend = new Resend(apiKey);
    const { error } = await resend.emails.send({
      from,
      to,
      subject: "Verify your JobDawg email",
      text: `Hi ${username},\n\nConfirm the email ${email} for your JobDawg account by opening this link (it expires in 24 hours):\n\n${link}\n\nIf you didn't sign up, you can ignore this email.`,
      html: `
        <div style="font-family:Arial,sans-serif;max-width:480px;margin:0 auto;padding:24px;color:#171717">
          <h1 style="font-size:24px;margin:0 0 16px">Job<span style="color:#ba0c2f">Dawg</span></h1>
          <p>Hi ${name},</p>
          <p>Confirm <strong>${forEmail}</strong> for your JobDawg account to finish signing up.</p>
          <p style="margin:28px 0">
            <a href="${link}" style="background:#ba0c2f;color:#fff;padding:12px 24px;border-radius:999px;text-decoration:none;font-weight:bold">Verify my email</a>
          </p>
          <p style="font-size:13px;color:#525252">This link expires in 24 hours. If the button doesn't work, paste this into your browser:<br><a href="${link}" style="color:#ba0c2f;word-break:break-all">${link}</a></p>
          <p style="font-size:13px;color:#525252">If you didn't sign up for JobDawg, you can ignore this email.</p>
        </div>`,
    });

    // resend returns errors instead of throwing
    if (error) {
      console.error("Resend rejected the verification email:", error);
      // in dev, still show the link so a bad resend setup doesn't lock anyone out
      if (process.env.NODE_ENV !== "production") {
        console.warn(`Verification link for ${email}: ${link}`);
      } // if
      return { sent: false, error: error.message };
    } // if

    return { sent: true };
  } catch (error) {
    console.error("Sending the verification email failed:", error);
    return { sent: false, error: "Could not send the verification email." };
  } // catch
} // sendVerificationEmail
