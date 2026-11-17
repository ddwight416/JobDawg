"use client";

import { useState, type ChangeEvent, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

/** Renders the signup form */

// shared empty form state
const emptyForm = { username: "", email: "", password: "", confirmPassword: "" };

// shared input styles
const inputClass =
  "mt-1 w-full rounded-xl border border-neutral-300 px-4 py-2.5 outline-none transition focus:border-dawg focus:ring-2 focus:ring-dawg/20";

// signup form component
export default function SignupForm() {
  const router = useRouter();

  // form state
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // keeps state in sync w what they type
  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    setForm({ ...form, [event.target.name]: event.target.value });
    setError("");
  } // handleChange

  // handles submit
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); // stop the reload

    // passwords have to match, no need to ask the server
    if (form.password !== form.confirmPassword) {
      setError("Passwords do not match.");
      return;
    } // if

    // disable the button & hide the old error
    setIsSubmitting(true);
    setError("");

    // send the request to the server
    try {
      // post the json & await the response
      const response = await fetch("/api/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: form.username,
          email: form.email,
          password: form.password,
        }),
      });

      // read the body, another promise
      const data: { message?: string } = await response.json();

      // not ok shows the server's msg
      if (!response.ok) {
        setError(data.message ?? "Could not create your account.");
        return;
      } // if

      const email = form.email.trim().toLowerCase();
      setForm(emptyForm);
      router.push(`/verify-email?email=${encodeURIComponent(email)}`);
    } catch (err) {
      console.error("Signup request failed:", err);
      setError("Something went wrong. Please try again.");
    } finally {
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
        <h1 className="text-2xl font-bold">Create your account</h1>

        {error && (
          <div role="alert" className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
            <p>{error}</p>
            {error.includes("account was saved") && (
              <Link className="mt-2 inline-block underline" href={`/verify-email?email=${encodeURIComponent(form.email)}`}>
                Request a new verification link
              </Link>
            )}
          </div>
        )}

        <div className="mt-6 space-y-4">
          <label className="block text-sm font-medium">
            Username
            <input
              name="username"
              value={form.username}
              onChange={handleChange}
              autoComplete="username"
              minLength={2}
              maxLength={40}
              required
              className={inputClass}
            />
          </label>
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
              autoComplete="new-password"
              minLength={6}
              required
              className={inputClass}
            />
          </label>
          <label className="block text-sm font-medium">
            Confirm password
            <input
              type="password"
              name="confirmPassword"
              value={form.confirmPassword}
              onChange={handleChange}
              autoComplete="new-password"
              minLength={6}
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
          {isSubmitting ? "Creating account…" : "Sign up"}
        </button>
        <p className="mt-4 text-center text-sm text-neutral-600">
          Already have an account?{" "}
          <Link href="/login" className="font-semibold text-dawg hover:underline">
            Log in
          </Link>
        </p>
      </form>
    </div>
  );
} // SignupForm
