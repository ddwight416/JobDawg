"use client";

import { useState, type ChangeEvent, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { doCredentialLogin } from "@/actions";
import ResendVerification from "./ResendVerification";

/** Renders the login form */

// props for the login form
interface LoginFormProps {
  justRegistered?: boolean; // true when signup sent us here
  justVerified?: boolean; // true when the verify email link sent us here
  initialEmail?: string; // prefill the email after signing up
  callbackUrl?: string; // where the proxy wanted to send the user
} // LoginFormProps

// shared input styles
const inputClass =
  "mt-1 w-full rounded-xl border border-neutral-300 px-4 py-2.5 outline-none transition focus:border-dawg focus:ring-2 focus:ring-dawg/20";

// function component for the login form
export default function LoginForm({
  justRegistered = false,
  justVerified = false,
  initialEmail = "",
  callbackUrl = "/",
}: LoginFormProps) {
  const router = useRouter();

  // form state
  const [form, setForm] = useState({ email: initialEmail, password: "" });
  const [error, setError] = useState(""); // red msg under the title
  const [isSubmitting, setIsSubmitting] = useState(false); // disables the button
  const [needsVerification, setNeedsVerification] = useState(false); // shows the resend link

  // keeps state in sync w what they type
  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    setForm({ ...form, [event.target.name]: event.target.value });
    setError(""); // hide the old error once they start fixing it
    setNeedsVerification(false);
  } // handleChange

  // handles submit, preventDefault stops the page reload
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);
    setError("");

    try {
      // package the fields like a normal html form
      const formData = new FormData(event.currentTarget);

      // await the server checking the login
      const result = await doCredentialLogin(formData);

      // wrong email or pass
      if (!result.success) {
        setError(result.error ?? "Invalid email or password.");
        setNeedsVerification(Boolean(result.needsVerification));
        setForm((current) => ({ ...current, password: "" })); // clear the pass
        return;
      } // if

      // first login goes to the questionnaire, otherwise the homepage or wherever they were going
      router.push(result.needsOnboarding ? "/preferences?welcome=1" : callbackUrl);
      // refresh so the navbar sees the new session
      router.refresh();
    } catch (err) {
      // the request itself failed
      console.error("Login request failed:", err);
      setError("Something went wrong. Please try again.");
    } finally {
      // runs either way, re-enable the button
      setIsSubmitting(false);
    } // finally
  } // handleSubmit

  // render the form
  return (
    <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center px-4 py-12">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-sm rounded-2xl border border-black/5 bg-white p-8 shadow-sm"
      >
        <h1 className="text-2xl font-bold">Welcome back</h1>

        {/* shown after a successful signup */}
        {justVerified && !error && (
          <p role="status" className="mt-4 rounded-xl bg-green-50 px-4 py-3 text-sm font-medium text-green-800">
            Email verified! Log in to get started.
          </p>
        )}
        {justRegistered && !justVerified && !error && (
          <p role="status" className="mt-4 rounded-xl bg-green-50 px-4 py-3 text-sm font-medium text-green-800">
            Account created! Log in to get started.
          </p>
        )}

        {/* shown after a failed login */}
        {error && (
          <div role="alert" className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
            <p>{error}</p>
            {needsVerification && (
              <div className="mt-2">
                <ResendVerification initialEmail={form.email} compact />
              </div>
            )}
          </div>
        )}

        <div className="mt-6 space-y-4">
          <label className="block text-sm font-medium">
            Email
            <input
              type="email"
              name="email"
              value={form.email}
              onChange={handleChange}
              placeholder="you@uga.edu"
              autoComplete="email"
              required
              className={inputClass}
            />
          </label>
          <label className="block text-sm font-medium">
            Password
            <input
              type="password"
              name="password"
              value={form.password}
              onChange={handleChange}
              autoComplete="current-password"
              required
              className={inputClass}
            />
          </label>
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="mt-6 w-full rounded-full bg-dawg py-3 font-semibold text-white transition-colors hover:bg-dawg-dark disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting ? "Logging in…" : "Log in"}
        </button>
        <p className="mt-4 text-center text-sm text-neutral-600">
          New to JobDawg?{" "}
          <Link href="/signup" className="font-semibold text-dawg hover:underline">
            Sign up
          </Link>
        </p>
      </form>
    </div>
  );
} // LoginForm
