import "server-only";
import { Resend } from "resend";

export async function sendDeadlineEmail({
  to,
  title,
  organization,
  deadline,
}: {
  to: string;
  title: string;
  organization: string;
  deadline: string;
}) {
  const apiKey = process.env.RESEND_KEY;
  const from = process.env.RESEND_FROM_EMAIL;
  if (!apiKey) throw new Error("RESEND_KEY is not configured.");
  if (!from) throw new Error("RESEND_FROM_EMAIL is not configured.");

  const resend = new Resend(apiKey);
  const date = new Date(deadline);
  if (Number.isNaN(date.getTime())) throw new Error("Invalid deadline.");

  const start = date.toISOString().slice(0, 10).replaceAll("-", "");
  const nextDay = new Date(date);
  nextDay.setUTCDate(nextDay.getUTCDate() + 1);
  const end = nextDay.toISOString().slice(0, 10).replaceAll("-", "");

  const calendar = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "BEGIN:VEVENT",
    `DTSTART;VALUE=DATE:${start}`,
    `DTEND;VALUE=DATE:${end}`,
    `SUMMARY:${title} application deadline at ${organization}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");

  const { data, error } = await resend.emails.send({
    from,
    to,
    subject: `Calendar Invite: ${title} Application Deadline`,
    text: `Your ${title} application deadline at ${organization} is ${deadline}. Open the attached file to add it to Outlook.`,
  });

  if (error) throw new Error(error.message);
  return data;
}

/** Creates a short natural-language summary of a job with Gemini. */
export async function summarizeJobPosting({
  title,
  organization,
  description,
  skills,
}: {
  title: string;
  organization: string;
  description: string;
  skills: string[];
}): Promise<string> {
  const apiKey = process.env.GEMINI_KEY || process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("Gemini API key is not configured.");

  const prompt = `Write a friendly, natural-language summary of this job posting for a student. Use 2-3 sentences, explain the main work and useful qualifications, and only use information provided. Do not invent details.\n\nTitle: ${title}\nOrganization: ${organization}\nDescription: ${description}\nSkills: ${skills.join(", ")}`;
  const model = process.env.GEMINI_MODEL || "gemini-3.5-flash";
  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify({ contents: [{ role: "user", parts: [{ text: prompt }] }] }),
      signal: AbortSignal.timeout(15_000),
    }
  );
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new Error(data?.error?.message ?? `Gemini request failed (${response.status}).`);
  const summary = data?.candidates?.[0]?.content?.parts?.map((part: { text?: string }) => part.text ?? "").join("").trim();
  if (!summary) throw new Error("Gemini returned an empty job summary.");
  return summary;
}

/** Emails a saved job summary to the account owner. */
export async function sendJobSummaryEmail({
  to,
  title,
  organization,
  summary,
  applicationLink,
  deadline,
  reminderSet,
}: {
  to: string;
  title: string;
  organization: string;
  summary: string;
  applicationLink: string;
  deadline: Date;
  reminderSet: boolean;
}) {
  const apiKey = process.env.RESEND_KEY;
  const from = process.env.RESEND_FROM_EMAIL;
  if (!apiKey) throw new Error("RESEND_KEY is not configured.");
  if (!from) throw new Error("RESEND_FROM_EMAIL is not configured.");
  const resend = new Resend(apiKey);
  const day = deadline.toISOString().slice(0, 10);
  const { data, error } = await resend.emails.send({
    from,
    to,
    subject: `Job saved: ${title} at ${organization}`,
    text: `${summary}\n\nYour personal target to apply is ${day} (three days after saving). This is a JobDawg reminder, not the employer's official deadline.${reminderSet ? " A reminder email has been set for two days after you saved this job." : " We could not set the two-day reminder."}\n\nView the posting: ${applicationLink}`,
  });
  if (error) throw new Error(error.message);
  return data;
}

/** Schedules the follow-up message for two days after the job was saved. */
export async function scheduleJobReminder({ to, title, organization, applicationLink, deadline, savedAt }: {
  to: string; title: string; organization: string; applicationLink: string; deadline: Date; savedAt: Date;
}): Promise<string> {
  const apiKey = process.env.RESEND_KEY;
  const from = process.env.RESEND_FROM_EMAIL;
  if (!apiKey || !from) throw new Error("Resend is not configured.");
  const scheduledAt = new Date(savedAt.getTime() + 2 * 24 * 60 * 60 * 1000).toISOString();
  const { data, error } = await new Resend(apiKey).emails.send({
    from, to, scheduledAt,
    subject: `Reminder: apply to ${title} at ${organization}`,
    text: `You saved ${title} at ${organization} two days ago. Your personal JobDawg apply-by target is ${deadline.toISOString().slice(0, 10)} (tomorrow). This is not the employer's official deadline.\n\nView the posting: ${applicationLink}`,
  });
  if (error || !data?.id) throw new Error(error?.message ?? "Could not schedule reminder.");
  return data.id;
}

export async function cancelJobReminder(id: string) {
  const apiKey = process.env.RESEND_KEY;
  if (!apiKey) throw new Error("RESEND_KEY is not configured.");
  const { error } = await new Resend(apiKey).emails.cancel(id);
  if (error) throw new Error(error.message);
}
// email verifcation using resend API 
export async function sendVerificationEmail(to: string, username: string, token: string) {
  const apiKey = process.env.RESEND_KEY;
  const from = process.env.RESEND_FROM_EMAIL;
  if (!apiKey) throw new Error("RESEND_KEY is not configured.");
  if (!from) throw new Error("RESEND_FROM_EMAIL is not configured.");

  const resend = new Resend(apiKey);
  const appUrl = process.env.NEXTAUTH_URL || process.env.AUTH_URL || "http://localhost:3000";
  const verifyUrl = `${appUrl}/verify-email?token=${encodeURIComponent(token)}&email=${encodeURIComponent(to)}`;
  const { data, error } = await resend.emails.send({
    from,
    to,
    subject: "Verify your JobDawg email",
    html: `<p>Hi ${username},</p><p>Confirm your email address to finish creating your JobDawg account.</p><p><a href="${verifyUrl}">Verify my email</a></p><p>This link expires in 24 hours.</p>`,
    text: `Hi ${username}, verify your JobDawg email by visiting: ${verifyUrl}. This link expires in 24 hours.`,
  });

  if (error) throw new Error(error.message);
  return data;
}
