"use client";

import { useEffect, useRef, useState, useTransition, type ChangeEvent, type DragEvent, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { OPPORTUNITY_TYPES, WORK_MODES } from "@/lib/opportunityOptions";
import {
  AVAILABILITY,
  EXPERIENCE_LEVELS,
  INDUSTRIES,
  SCHOOL_YEARS,
  type PreferencesFormValues,
} from "@/lib/preferenceOptions";
import LoadingProgress, { useLoadingProgress, type LoadingStage } from "@/components/LoadingProgress";

/** The onboarding questionnaire, also used later to edit the answers */

// shared input styles
const inputClass =
  "mt-1 w-full rounded-xl border border-neutral-300 bg-white px-4 py-2.5 outline-none transition focus:border-dawg focus:ring-2 focus:ring-dawg/20";
const chipClass =
  "flex cursor-pointer items-center gap-2 rounded-xl border border-neutral-300 px-4 py-3 text-sm font-medium has-[:checked]:border-dawg has-[:checked]:bg-dawg-light";

// steps for questionnaire
const STEPS = ["About you", "Your experience", "What you're looking for"] as const;

// the array fields that use checkboxes
type MultiField = "opportunityTypes" | "workModes" | "industries";

// names for the answers a resume can fill, for the "we filled in" note
const FIELD_LABELS: Partial<Record<keyof PreferencesFormValues, string>> = {
  schoolYear: "year in school",
  major: "major",
  skills: "skills",
  experienceLevel: "experience level",
  experienceSummary: "past experience",
  roles: "roles",
  opportunityTypes: "opportunity types",
  industries: "industries",
  locations: "locations",
  availability: "availability",
}; // FIELD_LABELS

// reading a resume usually takes about 5s
const RESUME_EXPECTED_MS = 5000;
const RESUME_STAGES: LoadingStage[] = [
  { at: 0, label: "Uploading your resume…" },
  { at: 12, label: "Scanning it with AI…" },
  { at: 50, label: "Pulling out your skills & experience…" },
  { at: 80, label: "Filling in your answers…" },
  { at: 90, label: "Almost there, finishing up…" },
];

// the form itself and the associated process (step by step)
export default function PreferencesForm({
  initialValues,
  isFirstTime,
}: {
  initialValues: PreferencesFormValues;
  isFirstTime: boolean; // new users get the welcome copy & step by step flow
}) {
  const router = useRouter();
  const [values, setValues] = useState<PreferencesFormValues>(initialValues);
  const [step, setStep] = useState(0);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [isLeaving, startLeaving] = useTransition(); // true while the homepage loads after "see my curated jobs"
  const dialogRef = useRef<HTMLDivElement>(null);
  const isLastStep = step === STEPS.length - 1;

  // resume drop in
  const fileRef = useRef<HTMLInputElement>(null);
  const [isReading, setIsReading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [resumeNote, setResumeNote] = useState(""); // what got filled in
  const [resumeError, setResumeError] = useState("");
  const resumeLoader = useLoadingProgress(isReading, RESUME_EXPECTED_MS);

  // focus the popup when it opens & let escape close it
  useEffect(() => {
    if (!showSuccess) return;
    dialogRef.current?.focus();
    router.prefetch("/"); // start loading the homepage now so the button feels instant
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setShowSuccess(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [showSuccess, router]);

  // the homepage is force-dynamic so push already gets fresh answers, a refresh right after would re-render this page instead
  function goToMatches() {
    startLeaving(() => router.push("/"));
  } // goToMatches

  // text, select & radio inputs
  function handleChange(event: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) {
    setValues({ ...values, [event.target.name]: event.target.value });
    setError("");
  } // handleChange

  // checkbox groups add or remove the value
  function toggle(field: MultiField, value: string) {
    const current = values[field] as string[];
    const next = current.includes(value) ? current.filter((item) => item !== value) : [...current, value];
    setValues({ ...values, [field]: next });
    setError("");
  } // toggle

  // what's missing on a step, so they can't skip ahead w blanks
  function stepError(index: number): string {
    if (index === 0) {
      if (!values.schoolYear) return "Please choose your year in school.";
    } else if (index === 1) {
      if (!values.experienceLevel) return "Please choose your experience level.";
    } else if (index === 2) {
      if (values.opportunityTypes.length === 0) return "Pick at least one type of opportunity.";
      if (!values.roles.trim()) return "Tell us what kinds of roles you're looking for.";
    } // else if
    return "";
  } // stepError

  // go to the next step, or show the first problem if they skipped ahead
  function goNext() {
    const problem = stepError(step);
    if (problem) {
      setError(problem);
      return;
    } // if
    setError("");
    setStep((current) => Math.min(current + 1, STEPS.length - 1));
  } // goNext

  // sends the resume to gemini & fills in what it found, nothing is saved til they submit
  async function readResume(file: File | undefined) {
    if (!file || isReading) return;
    setIsReading(true);
    setResumeError("");
    setResumeNote("");

    // send it to the server, get back the answers it could fill in
    try {
      const body = new FormData();
      body.append("resume", file);
      const response = await fetch("/api/preferences/resume", { method: "POST", body });
      const data: { values?: Partial<PreferencesFormValues>; filled?: string[]; message?: string } = await response.json();
      if (!response.ok || !data.values) throw new Error(data.message ?? `Could not read it (${response.status}).`);

      const filled = (data.filled ?? []) as (keyof PreferencesFormValues)[];
      if (filled.length === 0) {
        setResumeError("We couldn't find anything to fill in from that file. Try another one, or fill it in yourself.");
        return;
      } // if
      setValues((current) => ({ ...current, ...data.values }));
      // back to step 1 so they go through every answer
      setStep(0);
      setError("");
      const names = filled.map((field) => FIELD_LABELS[field]).filter(Boolean);
      setResumeNote(`We filled in your ${names.join(", ")} from ${file.name}. Go through each step and change anything that's off.`);
    } catch (err) {
      console.error("Reading the resume failed:", err);
      setResumeError(err instanceof Error ? err.message : "Could not read that resume.");
    } finally {
      setIsReading(false);
      if (fileRef.current) fileRef.current.value = ""; // lets them pick the same file again
    } // finally
  } // readResume

  // drag & drop onto the box
  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragging(false);
    readResume(event.dataTransfer.files?.[0]);
  } // handleDrop

  // the form only submits from the last step
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!isLastStep) {
      goNext();
      return;
    } // if

    // check every step, jump to the first one w a problem
    for (let index = 0; index < STEPS.length; index++) {
      const problem = stepError(index);
      if (problem) {
        setStep(index);
        setError(problem);
        return;
      } // if
    } // for

    setIsSubmitting(true);
    setError("");
    try {
      const response = await fetch("/api/preferences", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const data: { message?: string } = await response.json();
      if (!response.ok) {
        setError(data.message ?? `Could not save (${response.status}).`);
        return;
      } // if
      // saved, pop the success message
      setShowSuccess(true);
    } catch (err) {
      console.error("Saving preferences failed:", err);
      setError("Could not reach the server. Please try again.");
    } finally {
      setIsSubmitting(false);
    } // finally
  } // handleSubmit

  // the form itself, step by step
  return (
    <>
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-black/10 bg-white p-5 shadow-sm sm:p-8"
        noValidate
      >
        {/* resume drop in, fills the answers in for them to check */}
        <div
          onDragOver={(event) => {
            event.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`mb-7 flex flex-col items-center gap-3 rounded-2xl border-2 border-dashed px-5 py-6 text-center transition-colors sm:flex-row sm:text-left ${
            isDragging
              ? "border-dawg bg-dawg-light"
              : resumeLoader.visible
                ? "border-dawg/40 bg-white motion-safe:animate-card-wait"
                : "border-neutral-300 bg-cream/60"
          }`}
        >
          <div className="w-full flex-1">
            <p className="font-semibold">{resumeLoader.visible ? "Reading your resume…" : "Have a resume? Drop it here"}</p>
            {resumeLoader.visible ? (
              <LoadingProgress progress={resumeLoader.progress} stages={RESUME_STAGES} className="mt-3" />
            ) : (
              <p className="mt-1 text-sm text-neutral-600">
                We&rsquo;ll fill in the questions from it (PDF or text, up to 5 MB). You can still change every answer.
              </p>
            )}
          </div>
          <input
            ref={fileRef}
            type="file"
            accept=".pdf,.txt,.md,application/pdf,text/plain"
            className="hidden"
            onChange={(event) => readResume(event.target.files?.[0])}
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            disabled={isReading || resumeLoader.visible}
            className="inline-flex shrink-0 items-center justify-center rounded-full border border-dawg px-5 py-2 text-sm font-semibold leading-5 text-dawg hover:bg-dawg-light disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isReading ? "Reading…" : "Upload resume"}
          </button>
        </div>
        {resumeNote && (
          <p role="status" className="-mt-3 mb-7 rounded-xl bg-green-50 px-4 py-3 text-sm font-medium text-green-800">
            &#10003; {resumeNote}
          </p>
        )}
        {resumeError && (
          <p role="alert" className="-mt-3 mb-7 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
            {resumeError}
          </p>
        )}

        {/* progress, the steps are clickable once they're editing */}
        <ol className="grid grid-cols-3 gap-2">
          {STEPS.map((label, index) => (
            <li key={label}>
              <button
                type="button"
                onClick={() => {
                  if (index <= step || !isFirstTime) {
                    setStep(index);
                    setError("");
                  } // if
                }}
                className="w-full text-left"
                aria-current={index === step ? "step" : undefined}
              >
                <span className={`block h-1.5 rounded-full ${index <= step ? "bg-dawg" : "bg-neutral-200"}`} />
                <span className={`mt-2 block text-xs font-semibold sm:text-sm ${index === step ? "text-dawg" : "text-neutral-500"}`}>
                  {index + 1}. {label}
                </span>
              </button>
            </li>
          ))}
        </ol>

        {error && (
          <p role="alert" className="mt-6 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
            {error}
          </p>
        )}

        {/* step 1, about you */}
        {step === 0 && (
          <fieldset className="mt-6">
            <legend className="text-lg font-bold">About you</legend>
            <p className="mt-4 text-sm font-medium">Year in school *</p>
            <div className="mt-2 grid gap-2 sm:grid-cols-3">
              {SCHOOL_YEARS.map((year) => (
                <label key={year} className={chipClass}>
                  <input type="radio" name="schoolYear" value={year} checked={values.schoolYear === year} onChange={handleChange} />
                  {year}
                </label>
              ))}
            </div>
            <label className="mt-5 block text-sm font-medium">
              Major or field of study
              <input name="major" value={values.major} onChange={handleChange} maxLength={120} className={inputClass} placeholder="e.g. Computer Science" />
            </label>
            <label className="mt-5 block text-sm font-medium">
              Skills
              <input name="skills" value={values.skills} onChange={handleChange} className={inputClass} placeholder="e.g. Python, Excel, public speaking" />
              <span className="mt-1 block text-xs font-normal text-neutral-500">Separate skills with commas.</span>
            </label>
          </fieldset>
        )}

        {/* step 2, experience */}
        {step === 1 && (
          <fieldset className="mt-6">
            <legend className="text-lg font-bold">Your experience</legend>
            <p className="mt-4 text-sm font-medium">How much work experience do you have? *</p>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              {EXPERIENCE_LEVELS.map((level) => (
                <label key={level} className={chipClass}>
                  <input type="radio" name="experienceLevel" value={level} checked={values.experienceLevel === level} onChange={handleChange} />
                  {level}
                </label>
              ))}
            </div>
            <label className="mt-5 block text-sm font-medium">
              Tell us about past jobs, internships, projects, or clubs
              <textarea
                name="experienceSummary"
                value={values.experienceSummary}
                onChange={handleChange}
                maxLength={1500}
                className={`${inputClass} min-h-32`}
                placeholder="e.g. Built a React app for a class project, worked as a barista for a year, member of the UGA Data Science club"
              />
            </label>
          </fieldset>
        )}

        {/* step 3, job preferences */}
        {step === 2 && (
          <fieldset className="mt-6">
            <legend className="text-lg font-bold">What you&rsquo;re looking for</legend>

            <p className="mt-4 text-sm font-medium">Types of opportunities *</p>
            <div className="mt-2 grid gap-2 sm:grid-cols-3">
              {OPPORTUNITY_TYPES.map((type) => (
                <label key={type} className={chipClass}>
                  <input type="checkbox" checked={values.opportunityTypes.includes(type)} onChange={() => toggle("opportunityTypes", type)} />
                  {type}
                </label>
              ))}
            </div>

            <label className="mt-5 block text-sm font-medium">
              What roles are you interested in? *
              <input name="roles" value={values.roles} onChange={handleChange} maxLength={300} className={inputClass} placeholder="e.g. software engineering, data analyst, marketing" />
            </label>

            <p className="mt-5 text-sm font-medium">Work mode</p>
            <div className="mt-2 grid gap-2 sm:grid-cols-3">
              {WORK_MODES.map((mode) => (
                <label key={mode} className={chipClass}>
                  <input type="checkbox" checked={values.workModes.includes(mode)} onChange={() => toggle("workModes", mode)} />
                  {mode}
                </label>
              ))}
            </div>

            <p className="mt-5 text-sm font-medium">Industries</p>
            <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {INDUSTRIES.map((industry) => (
                <label key={industry} className={chipClass}>
                  <input type="checkbox" checked={values.industries.includes(industry)} onChange={() => toggle("industries", industry)} />
                  {industry}
                </label>
              ))}
            </div>

            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              <label className="block text-sm font-medium sm:col-span-2">
                Preferred locations
                <input name="locations" value={values.locations} onChange={handleChange} maxLength={200} className={inputClass} placeholder="e.g. Athens, GA; Atlanta, GA; Remote" />
              </label>
              <label className="block text-sm font-medium">
                Availability
                <select name="availability" value={values.availability} onChange={handleChange} className={inputClass}>
                  <option value="">Select one</option>
                  {AVAILABILITY.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block text-sm font-medium">
                Pay expectation
                <input name="payExpectation" value={values.payExpectation} onChange={handleChange} maxLength={60} className={inputClass} placeholder="e.g. $15+/hr or unpaid is OK" />
              </label>
            </div>
          </fieldset>
        )}

        {/* step buttons */}
        <div className="mt-8 flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
          {step > 0 ? (
            <button
              type="button"
              onClick={() => {
                setError("");
                setStep((current) => current - 1);
              }}
              className="rounded-full border border-neutral-300 px-5 py-2.5 font-semibold hover:bg-neutral-50"
            >
              &larr; Back
            </button>
          ) : (
            <span />
          )}
          <button
            type="submit"
            disabled={isSubmitting}
            className="rounded-full bg-dawg px-6 py-2.5 font-semibold text-white hover:bg-dawg-dark disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting ? "Saving…" : isLastStep ? (isFirstTime ? "Finish & find my jobs" : "Save changes") : "Next →"}
          </button>
        </div>
      </form>

      {/* success popup */}
      {showSuccess && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 px-4" onClick={() => setShowSuccess(false)}>
          <div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="prefs-saved-title"
            tabIndex={-1}
            onClick={(event) => event.stopPropagation()}
            className="w-full max-w-md rounded-2xl bg-white p-8 text-center shadow-xl outline-none"
          >
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-green-100 text-2xl text-green-700" aria-hidden>
              &#10003;
            </div>
            <h2 id="prefs-saved-title" className="mt-4 text-2xl font-bold">
              {isFirstTime ? "You're all set!" : "Preferences updated!"}
            </h2>
            <p className="mt-3 text-neutral-600">
              Your answers were saved. We&rsquo;re using them to curate jobs for you on the homepage. You can change them anytime from <span className="font-semibold">Preferences</span>.
            </p>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-center">
              <button
                type="button"
                onClick={() => setShowSuccess(false)}
                disabled={isLeaving}
                className="inline-flex items-center justify-center whitespace-nowrap rounded-full border border-neutral-300 px-5 py-2.5 text-center font-semibold hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-60"
              >
                Edit my answers
              </button>
              <button
                type="button"
                onClick={goToMatches}
                disabled={isLeaving}
                aria-busy={isLeaving}
                className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full bg-dawg px-5 py-2.5 text-center font-semibold text-white hover:bg-dawg-dark disabled:cursor-wait disabled:opacity-80"
              >
                {isLeaving && (
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-hidden="true" />
                )}
                {isLeaving ? "Opening your matches…" : <>See my curated jobs &rarr;</>}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
} // PreferencesForm
