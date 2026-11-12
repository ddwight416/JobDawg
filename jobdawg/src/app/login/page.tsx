import LoginForm from "@/components/LoginForm";

/** Reads the query string and passes it to the login form */

// we can read the query string in a server component but not client
export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ registered?: string; verified?: string; email?: string; callbackUrl?: string }>;
}) {
  
  // searchParams is a promise so await it
  const { registered, verified, email, callbackUrl } = await searchParams;

  // only redirect inside our site, never to another one (open redirect)
  const safeCallbackUrl =
    callbackUrl && callbackUrl.startsWith("/") && !callbackUrl.startsWith("//")
      ? callbackUrl
      : "/";

  // pass the query string to the login form so it can show messages or prefill the email
  return (
    <LoginForm
      justRegistered={registered === "1"}
      justVerified={verified === "1"}
      initialEmail={email ?? ""}
      callbackUrl={safeCallbackUrl}
    />
  );
} // LoginPage
