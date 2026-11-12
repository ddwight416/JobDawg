"use client";

import { useState, type FormEvent } from "react";

/** Button (and email box if needed) that asks for a new verification link */
export default function ResendVerification({
  initialEmail = "",
  showEmailInput = true,
  compact = false,
}: {
  initialEmail?: string;
  showEmailInput?: boolean; // hide it when we already know the email
  compact?: boolean; // smaller link style for inside the login form
}) {
  const [email, setEmail] = useState(initialEmail);
  const [status, setStatus] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [message, setMessage] = useState("");

  // posts the email & shows what the server said
  async function handleSubmit(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    
    // error check & make sure the user entered an email
    if (!email.trim()) {
      setStatus("error");
      setMessage("Enter the email you signed up with.");
      return;
    } // if

    // send the request
    setStatus("sending");
    setMessage("");

    // send the request to the server
    try {
      const response = await fetch("/api/verify-email/resend", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data: { message?: string } = await response.json();
      setStatus(response.ok ? "done" : "error");
      setMessage(data.message ?? (response.ok ? "Sent!" : "Could not resend the email."));
    } catch (error) {
      console.error("Resend verification failed:", error);
      setStatus("error");
      setMessage("Could not reach the server. Please try again.");
    } // catch
  } // handleSubmit


  // the feedback message below the button
  const feedback = message && (
    <p
      role={status === "error" ? "alert" : "status"}
      className={`mt-2 text-sm font-medium ${status === "error" ? "text-red-700" : "text-green-800"}`}
    >
      {message}
    </p>
  );

  // the small inline version for the login error box
  if (compact) {
    return (
      <div>
        <button
          type="button"
          onClick={() => handleSubmit()}
          disabled={status === "sending"}
          className="font-semibold text-dawg underline underline-offset-2 hover:text-dawg-dark disabled:opacity-60"
        >
          {status === "sending" ? "Sending…" : "Resend verification email"}
        </button>
        {feedback}
      </div>
    );
  } // if

  return (
    <form onSubmit={handleSubmit} className="mt-6 text-left">
      {showEmailInput && (
        <label className="block text-sm font-medium">
          Email
          <input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@uga.edu"
            autoComplete="email"
            required
            className="mt-1 w-full rounded-xl border border-neutral-300 px-4 py-2.5 outline-none transition focus:border-dawg focus:ring-2 focus:ring-dawg/20"
          />
        </label>
      )}
      <button
        type="submit"
        disabled={status === "sending"}
        className="mt-4 w-full rounded-full border border-dawg py-2.5 font-semibold text-dawg transition-colors hover:bg-dawg-light disabled:cursor-not-allowed disabled:opacity-60"
      >
        {status === "sending" ? "Sending…" : "Resend verification email"}
      </button>
      {feedback}
    </form>
  );
} // ResendVerification
