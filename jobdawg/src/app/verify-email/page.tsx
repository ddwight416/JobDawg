import VerifyEmailClient from "@/components/VerifyEmailClient";

export default async function VerifyEmailPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string; email?: string }>;
}) {
  // Pass the link's token and optional email to the client page.
  const { token = "", email = "" } = await searchParams;
  return <VerifyEmailClient token={token} initialEmail={email} />;
}
