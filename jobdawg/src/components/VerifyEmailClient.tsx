"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

export default function VerifyEmailClient({ token, initialEmail }: { token: string; initialEmail: string }) {
  const [email, setEmail] = useState(initialEmail);
  const [message, setMessage] = useState(token ? "Verifying your email…" : "Check your inbox for the verification link.");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(Boolean(token));

  useEffect(() => {
    if (!token) return;
    // Verify automatically when the user opens a link containing a token.
    let cancelled = false;
    fetch("/api/verify-email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    })
      .then(async (response) => {
        const data = (await response.json()) as { message?: string };
        if (!response.ok) throw new Error(data.message ?? "Could not verify your email.");
        if (!cancelled) setMessage(data.message ?? "Your email is verified.");
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Could not verify your email.");
      })
      .finally(() => {
        if (!cancelled) setBusy(false);
      });
    return () => {
      cancelled = true;
    };
  }, [token]);

  async function resend() {
    // Request a fresh verification link for the entered email.
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/resend-verification", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = (await response.json()) as { message?: string };
      if (!response.ok) throw new Error(data.message ?? "Could not resend the email.");
      setMessage(data.message ?? "If the account needs verification, a new link is on its way.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not resend the email.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-lg flex-col justify-center px-4 py-12">
      <section className="rounded-2xl border border-black/10 bg-white p-8 shadow-sm">
        <h1 className="text-2xl font-bold">Verify your email</h1>
        <p role={error ? "alert" : "status"} className={`mt-4 text-sm ${error ? "text-red-700" : "text-neutral-700"}`}>
          {error || message}
        </p>

        {!token && (
          <div className="mt-6 space-y-4">
            <label className="block text-sm font-medium">
              Email address
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                autoComplete="email"
                className="mt-1 w-full rounded-xl border border-neutral-300 px-4 py-2.5"
              />
            </label>
            <button
              type="button"
              onClick={resend}
              disabled={busy || !email}
              className="rounded-full bg-dawg px-5 py-2.5 font-semibold text-white disabled:opacity-50"
            >
              {busy ? "Sending…" : "Resend verification email"}
            </button>
          </div>
        )}

        {!busy && !error && token && <Link className="mt-6 inline-block font-semibold text-dawg underline" href="/login">Go to login</Link>}
        {error && token && initialEmail && (
          <button type="button" onClick={resend} disabled={busy} className="mt-6 rounded-full bg-dawg px-5 py-2.5 font-semibold text-white disabled:opacity-50">
            {busy ? "Sending…" : "Send a new link"}
          </button>
        )}
      </section>
    </main>
  );
}
