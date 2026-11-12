"use client";

import { useState } from "react";
import { isRoleSearchLink, type RecommendationData } from "@/lib/preferenceOptions";

/** The not interested section of the tracker, to revisit jobs they passed on */
// a hidden job never comes back in their matches until they move it back here
export default function HiddenJobs({ initialJobs }: { initialJobs: RecommendationData[] }) {
  const [jobs, setJobs] = useState(initialJobs);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  // puts it back in their matches
  async function handleUnhide(job: RecommendationData) {
    setBusyId(job.id);
    setMessage("");
    setError("");
   
    // call the API to move it back to their matches
    try {
      const resp = await fetch("/api/recommendations/restore", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ recommendationId: job.id }),
      });
      const data: { message?: string } = await resp.json();
      if (!resp.ok) throw new Error(data.message ?? `Could not unhide it (${resp.status}).`);
      setJobs((current) => current.filter((item) => item.id !== job.id));
      setMessage(data.message ?? "It's back in your matches.");
    } catch (err) {
      console.error("Unhiding the job failed:", err);
      setError(err instanceof Error ? err.message : "Could not unhide that job.");
    } finally {
      setBusyId(null);
    } // finally
  } // handleUnhide

  // the list of jobs they passed on
  return (
    <section id="hidden-jobs" className="mt-12 scroll-mt-24">
      <h2 className="text-xl font-bold">Not interested</h2>
      <p className="mt-1 text-sm text-neutral-600">
        Jobs you passed on from your matches. We won&rsquo;t suggest them, or anything else at those companies, again unless you move them back.
      </p>

      {message && (
        <p role="status" className="mt-4 rounded-xl bg-green-50 px-4 py-3 text-sm font-medium text-green-800">
          &#10003; {message}
        </p>
      )}
      {error && (
        <p role="alert" className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          {error}
        </p>
      )}

      {jobs.length === 0 ? (
        <p className="mt-5 text-sm text-neutral-500">Nothing here yet. Jobs you mark &ldquo;Not interested&rdquo; show up here.</p>
      ) : (
        <ul className="mt-5 divide-y divide-black/5 rounded-2xl border border-black/10 bg-white px-5 shadow-sm">
          {jobs.map((job) => (
            <li key={job.id} className="flex items-center justify-between gap-4 py-3">
              <div className="min-w-0">
                <p className="truncate font-semibold text-ink">{job.title}</p>
                <p className="truncate text-sm text-neutral-500">
                  {job.organization}
                  {job.location && <> &middot; {job.location}</>}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {/* revisit the posting */}
                <a
                  href={job.applicationLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hidden rounded-full px-3 py-1.5 text-sm font-semibold leading-5 text-dawg hover:bg-dawg-light sm:inline-flex"
                >
                  {isRoleSearchLink(job.applicationLink) ? "Find posting ↗" : "View posting ↗"}
                </a>
                <button
                  type="button"
                  onClick={() => handleUnhide(job)}
                  disabled={busyId === job.id}
                  className="inline-flex items-center justify-center rounded-full border border-neutral-300 px-4 py-1.5 text-sm font-semibold leading-5 hover:bg-neutral-50 disabled:opacity-60"
                >
                  {busyId === job.id ? "Moving…" : "Back to matches"}
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
} // HiddenJobs
