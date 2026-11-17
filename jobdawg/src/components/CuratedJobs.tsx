"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { RecommendationData } from "@/lib/preferenceOptions";
import LoadingProgress, { useLoadingProgress, type LoadingStage } from "@/components/LoadingProgress";
import Card from "@/components/Card";

/** The gemini curated jobs on the homepage & find opportunities */

// apply opens the posting, then when they come back we ask if they applied & not interested drops a job & the next one slides in

// cards shown, the server keeps a couple of spares past these
const VISIBLE_COUNT = 8;
// the job they went off to apply to, kept in the browser so the question survives closing the tab
const PENDING_KEY = "jobdawg:pendingApply";
// a fresh list of 8 usually takes about 7s
const CURATE_EXPECTED_MS = 7000;
const CURATE_STAGES: LoadingStage[] = [
  { at: 0, label: "Reading your preferences…" },
  { at: 15, label: "Asking AI for roles that fit you…" },
  { at: 55, label: "Checking each match against your experience…" },
  { at: 80, label: "Writing up why each one fits…" },
  { at: 90, label: "Almost there, finishing up…" },
];
// skeleton cards shown while curating
const SKELETON_COUNT = 4;
// gap between each card's color shift, so they ripple instead of blinking together
const CARD_STAGGER_S = 0.45;

type PendingApply = Pick<RecommendationData, "id" | "title" | "organization">;

// localStorage can throw (private mode, blocked storage), so every read & write is wrapped
function readPending(): PendingApply | null {
  try {
    const raw = window.localStorage.getItem(PENDING_KEY);
    return raw ? (JSON.parse(raw) as PendingApply) : null;
  } catch {
    return null;
  } // catch
} // readPending

// localStorage can throw (private mode, blocked storage), so every read & write is wrapped
function writePending(job: PendingApply | null) {
  try {
    if (job) window.localStorage.setItem(PENDING_KEY, JSON.stringify(job));
    else window.localStorage.removeItem(PENDING_KEY);
  } catch {
    // the question just won't survive a reload
  } // catch
} // writePending

// the curated jobs list, with apply & not interested
export default function CuratedJobs() {
  const router = useRouter();
  const [jobs, setJobs] = useState<RecommendationData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [message, setMessage] = useState(""); // green banner
  const [actionError, setActionError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [refilling, setRefilling] = useState(0); // not interested refills still on their way
  const [askApplied, setAskApplied] = useState<PendingApply | null>(null); // the did you apply popup
  const [isConfirming, setIsConfirming] = useState(false);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [hidden, setHidden] = useState<RecommendationData | null>(null); // last job they passed on, for undo
  const dialogRef = useRef<HTMLDivElement>(null);
  const loader = useLoadingProgress(isLoading || isRefreshing, CURATE_EXPECTED_MS);

  // the visible cards and empty slots
  const visible = jobs.slice(0, VISIBLE_COUNT);
  // empty slots while a refill is coming
  const placeholders = Math.min(refilling, Math.max(0, VISIBLE_COUNT - visible.length));

  // load the saved list, the server asks gemini if there isn't one yet
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      setIsLoading(true);
      setLoadError("");

      // fetch the list from the server
      try {
        const response = await fetch("/api/recommendations", { signal: controller.signal, cache: "no-store" });
        const data: { recommendations?: RecommendationData[]; message?: string } = await response.json();
        if (!response.ok) throw new Error(data.message ?? `Request failed (${response.status})`);
        setJobs(data.recommendations ?? []);
      } catch (error) {
        if (controller.signal.aborted) return;
        console.error("Loading matches failed:", error);
        setLoadError(error instanceof Error ? error.message : "Could not load your matches.");
      } finally {
        if (!controller.signal.aborted) setIsLoading(false);
      } // finally
    } // load
    load();
    return () => controller.abort();
  }, [reloadKey]); // useEffect

  // shows the popup if they left to apply somewhere
  const checkPending = useCallback(() => {
    const pending = readPending();
    if (pending) setAskApplied(pending);
  }, []); // checkPending

  // ask when they come back to this tab, or when they open the site again later
  useEffect(() => {
    // checked after the first paint, localStorage isn't there during the server render
    const timer = window.setTimeout(checkPending, 0);
    const onVisible = () => {
      if (document.visibilityState === "visible") checkPending();
    }; // onVisible
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
    }; // cleanup
  }, [checkPending]); // useEffect

  // focus the popup & let escape close it (same as "not yet")
  useEffect(() => {
    if (!askApplied) return;
    dialogRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") answerNotYet();
    }; // onKey
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [askApplied]); // useEffect

  // asks gemini for a brand new list
  async function handleRefresh() {
    setIsRefreshing(true);
    setActionError("");
    setMessage("");
    try {
      const response = await fetch("/api/recommendations", { method: "POST" });
      const data: { recommendations?: RecommendationData[]; message?: string } = await response.json();
      if (!response.ok) throw new Error(data.message ?? `Refresh failed (${response.status})`);
      setJobs(data.recommendations ?? []);
      setMessage("Here's a fresh set of matches.");
    } catch (error) {
      console.error("Refreshing matches failed:", error);
      setActionError(error instanceof Error ? error.message : "Could not refresh your matches.");
    } finally {
      setIsRefreshing(false);
    } // finally
  } // handleRefresh

  // runs when they click apply, the link itself opens the posting so popup blockers don't stop it
  function handleApply(job: RecommendationData) {
    if (job.applied) return; // already applied, just opening the posting again
    const pending = { id: job.id, title: job.title, organization: job.organization };
    writePending(pending);
    setActionError("");
    setMessage("");
  } // handleApply

  async function handleSave(job: RecommendationData) {
    if (job.tracked || savingId) return;
    setSavingId(job.id);
    setActionError("");
    setMessage("");
    try {
      const response = await fetch("/api/recommendations/save", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ recommendationId: job.id }),
      });
      const data: { message?: string; opportunityId?: string } = await response.json();
      if (!response.ok || !data.opportunityId) throw new Error(data.message ?? "Could not save this job.");
      setJobs((current) => current.map((item) => item.id === job.id
        ? { ...item, tracked: true, saved: true, opportunityId: data.opportunityId }
        : item));
      setMessage(data.message ?? "Job saved.");
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Could not save this job.");
    } finally {
      setSavingId(null);
    }
  }

  // yes, they applied, so it goes in the tracker as applied & we take them there
  async function answerApplied() {
    if (!askApplied) return;
    setIsConfirming(true);
    setActionError("");
    try {
      const response = await fetch("/api/recommendations/apply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ recommendationId: askApplied.id }),
      });
      const data: { message?: string; opportunityId?: string } = await response.json();
      if (!response.ok || !data.opportunityId) {
        throw new Error(data.message ?? `Could not add it (${response.status}).`);
      } // if
      writePending(null);
      setAskApplied(null);
      router.push("/tracker");
      router.refresh();
    } catch (error) {
      console.error("Tracking the application failed:", error);
      setActionError(error instanceof Error ? error.message : "Could not add it to your tracker.");
      writePending(null);
      setAskApplied(null);
    } finally {
      setIsConfirming(false);
    } // finally
  } // answerApplied

  // not yet, so nothing changes & they stay here
  function answerNotYet() {
    writePending(null);
    setAskApplied(null);
  } // answerNotYet

  // not interested, the card goes now & the server sends a replacement
  async function handleNotInterested(job: RecommendationData) {
    setJobs((current) => current.filter((item) => item.id !== job.id));
    setHidden(job);
    setActionError("");
    setMessage("");
    setRefilling((count) => count + 1);
    try {
      const response = await fetch("/api/recommendations/dismiss", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ recommendationId: job.id }),
      });
      const data: { added?: RecommendationData[]; message?: string } = await response.json();
      if (!response.ok) throw new Error(data.message ?? `Could not remove it (${response.status}).`);
      const added = data.added ?? [];
      // add the new ones the server made, skipping any we already have
      setJobs((current) => [...current, ...added.filter((item) => !current.some((have) => have.id === item.id))]);
      if (data.message && added.length === 0) setActionError(data.message);
    } catch (error) {
      console.error("Not interested failed:", error);
      setActionError(error instanceof Error ? error.message : "Could not remove that job.");
    } finally {
      setRefilling((count) => count - 1);
    } // finally
  } // handleNotInterested

  // undo, puts the job they just hid back at the top
  async function handleUndoHide() {
    if (!hidden) return;
    const job = hidden;
    setHidden(null);
    try {
      const response = await fetch("/api/recommendations/restore", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ recommendationId: job.id }),
      });
      const data: { job?: RecommendationData; message?: string } = await response.json();
      if (!response.ok || !data.job) throw new Error(data.message ?? `Could not undo (${response.status}).`);
      const restored = data.job;
      setJobs((current) => [restored, ...current.filter((item) => item.id !== restored.id)]);
    } catch (error) {
      console.error("Undoing not interested failed:", error);
      setActionError(error instanceof Error ? error.message : "Could not undo that.");
    } // catch
  } // handleUndoHide

  // the main renderm 
  return (
    <div>
      {/* header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold">Curated for you</h2>
          <p className="mt-1 text-neutral-600">
            Picked by AI from your experience & preferences. Save a job to your tracker and get an email summary.
          </p>
        </div>
        {/* shrink-0 & nowrap keep the buttons on one line, the long description used to squeeze them into two */}
        <div className="flex shrink-0 gap-2">
          <Link
            href="/preferences"
            className="inline-flex items-center justify-center whitespace-nowrap rounded-full border border-neutral-300 bg-white px-4 py-2 text-center text-sm font-semibold leading-5 hover:bg-neutral-50"
          >
            Edit preferences
          </Link>
          <button
            type="button"
            onClick={handleRefresh}
            disabled={isLoading || isRefreshing}
            className="inline-flex items-center justify-center whitespace-nowrap rounded-full border border-dawg px-4 py-2 text-center text-sm font-semibold leading-5 text-dawg hover:bg-dawg-light disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isRefreshing ? "Finding new matches…" : "Refresh matches"}
          </button>
        </div>
      </div>

      {/* banners */}
      {message && (
        <p role="status" className="mt-5 rounded-2xl border border-green-200 bg-green-50 px-5 py-3 font-semibold text-green-800">
          &#10003; {message}
        </p>
      )}
      {hidden && (
        <div role="status" className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl border border-black/10 bg-white px-5 py-3 text-sm">
          <p className="flex-1 text-neutral-700">
            Hidden. We won&rsquo;t suggest <span className="font-semibold text-ink">{hidden.title}</span> at {hidden.organization} again. It&rsquo;s saved in your tracker under Not interested.
          </p>
          <button type="button" onClick={handleUndoHide} className="font-semibold text-dawg hover:underline">
            Undo
          </button>
          <Link href="/tracker#hidden-jobs" className="font-semibold text-neutral-500 hover:text-ink hover:underline">
            See in tracker
          </Link>
          <button
            type="button"
            onClick={() => setHidden(null)}
            aria-label="Dismiss"
            className="text-lg leading-none text-neutral-400 hover:text-ink"
          >
            &times;
          </button>
        </div>
      )}
      {actionError && (
        <p role="alert" className="mt-5 rounded-2xl border border-red-200 bg-red-50 px-5 py-3 font-semibold text-red-700">
          {actionError}
        </p>
      )}

      {/* loading, error, empty or the cards */}
      {isLoading || isRefreshing || loader.visible ? (
        <div className="mt-6">
          <LoadingProgress progress={loader.progress} stages={CURATE_STAGES} />
          <div className="mt-5 grid gap-5 md:grid-cols-2" aria-hidden="true">
            {Array.from({ length: SKELETON_COUNT }, (_, index) => (
              <div
                key={index}
                className="h-56 rounded-2xl border border-black/5 bg-white motion-safe:animate-card-wait"
                style={{ animationDelay: `${index * CARD_STAGGER_S}s` }}
              />
            ))}
          </div>
        </div>
      ) : loadError ? (
        <div className="mt-8 rounded-2xl border border-black/10 bg-white px-6 py-10 text-center">
          <p className="font-semibold text-red-700">{loadError}</p>
          <button
            type="button"
            onClick={() => setReloadKey((key) => key + 1)}
            className="mt-4 rounded-full border border-dawg px-5 py-2 font-semibold text-dawg hover:bg-dawg-light"
          >
            Try again
          </button>
        </div>
      ) : visible.length === 0 && placeholders === 0 ? (
        <p className="mt-8 text-neutral-600">No matches yet. Try refreshing or updating your preferences.</p>
      ) : (
        <ul className="mt-6 grid gap-5 md:grid-cols-2">
          {visible.map((job) => (
            <li key={job.id}>
              <Card className="h-full p-6">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-lg font-semibold text-ink">{job.title}</h3>
                  <p className="mt-1 text-sm text-neutral-500">
                    {job.organization}
                    {job.location && <> &middot; {job.location}</>}
                  </p>
                </div>
                <span className="shrink-0 rounded-full bg-dawg-light px-3 py-1 text-xs font-semibold text-dawg">
                  {job.type}
                </span>
              </div>

              {/* quick facts */}
              {(job.workMode || job.pay) && (
                <p className="mt-3 text-xs font-medium text-neutral-600">
                  {[job.workMode, job.pay].filter(Boolean).join(" · ")}
                </p>
              )}

              <p className="mt-3 text-sm text-neutral-700">{job.description}</p>

              {job.matchReason && (
                <p className="mt-3 rounded-xl bg-cream px-4 py-2.5 text-sm text-neutral-700">
                  <span className="font-semibold text-ink">Why it fits: </span>
                  {job.matchReason}
                </p>
              )}

              {job.skills.length > 0 && (
                <ul className="mt-3 flex flex-wrap gap-1.5">
                  {job.skills.map((skill) => (
                    <li key={skill} className="rounded-full bg-neutral-100 px-2.5 py-0.5 text-xs text-neutral-700">
                      {skill}
                    </li>
                  ))}
                </ul>
              )}

              {/* save, apply & not interested */}
              <div className="mt-auto flex flex-wrap items-center gap-3 pt-5">
                <button
                  type="button"
                  onClick={() => handleSave(job)}
                  disabled={Boolean(job.tracked) || savingId === job.id}
                  aria-label={job.tracked ? `${job.title} is in your tracker` : `Save ${job.title}`}
                  title={job.tracked ? "Saved in tracker" : "Save job and email summary"}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-dawg text-dawg hover:bg-dawg-light disabled:cursor-default disabled:opacity-60"
                >
                  <svg aria-hidden="true" viewBox="0 0 24 24" fill={job.tracked ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.8" className="h-5 w-5">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 3.75h12v16.5l-6-4-6 4V3.75Z" />
                  </svg>
                </button>
                <a
                  href={job.applicationLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => handleApply(job)}
                  className="inline-flex items-center justify-center rounded-full bg-dawg px-5 py-2 text-sm font-semibold leading-5 text-white hover:bg-dawg-dark"
                >
                  {job.applied ? "Open application ↗" : "Apply ↗"}
                </a>
                {job.tracked ? (
                  <Link href="/tracker" className="text-sm font-semibold text-green-700 hover:underline">
                    &#10003; {job.applied ? "Applied" : "Saved"} in your tracker
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleNotInterested(job)}
                    className="ml-auto rounded-full px-3 py-2 text-sm font-semibold leading-5 text-neutral-500 hover:bg-neutral-100 hover:text-ink"
                  >
                    Not interested
                  </button>
                )}
              </div>
              </Card>
            </li>
          ))}

          {/* a slot waiting on its replacement */}
          {Array.from({ length: placeholders }, (_, index) => (
            <li
              key={`refill-${index}`}
              className="flex h-56 items-center justify-center rounded-2xl border border-black/5 bg-white motion-safe:animate-card-wait"
              style={{ animationDelay: `${index * CARD_STAGGER_S}s` }}
            >
              <span className="text-sm font-medium text-neutral-400">Finding another match…</span>
            </li>
          ))}
        </ul>
      )}

      {/* did you apply popup, shows when they come back from the posting */}
      {askApplied && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 px-4" onClick={answerNotYet}>
          <div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="applied-title"
            tabIndex={-1}
            onClick={(event) => event.stopPropagation()}
            className="w-full max-w-md rounded-2xl bg-white p-8 text-center shadow-xl outline-none"
          >
            <p className="text-sm font-semibold uppercase tracking-wider text-dawg">Welcome back</p>
            <h2 id="applied-title" className="mt-2 text-2xl font-bold">
              Did you apply?
            </h2>
            <p className="mt-3 text-neutral-600">
              <span className="font-semibold text-ink">{askApplied.title}</span> at {askApplied.organization}
            </p>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-center">
              <button
                type="button"
                onClick={answerNotYet}
                disabled={isConfirming}
                className="rounded-full border border-neutral-300 px-5 py-2.5 font-semibold hover:bg-neutral-50 disabled:opacity-60"
              >
                Not yet
              </button>
              <button
                type="button"
                onClick={answerApplied}
                disabled={isConfirming}
                className="rounded-full bg-dawg px-5 py-2.5 font-semibold text-white hover:bg-dawg-dark disabled:opacity-60"
              >
                {isConfirming ? "Adding to tracker…" : "Yes, add it to my tracker"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
} // CuratedJobs
