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
