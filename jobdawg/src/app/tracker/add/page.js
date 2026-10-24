"use client";

import { useState } from "react";
import Link from "next/link";
import AccessRequired from "@/components/AccessRequired";
import { useAuth } from "@/components/AuthContext";
import { useTracker } from "@/components/TrackerContext";

// this is a placeholder for now for the oppurtunity object
const emptyItem = {
  type: "",
  title: "",
  organization: "",
  location: "",
  workMode: "",
  pay: "",
  deadline: "",
  applicationLink: "",
  skills: "",
  description: "",
};

// styles for the input fields
const inputClass =
  "mt-1 w-full rounded-xl border border-neutral-300 bg-white px-4 py-2.5 outline-none transition focus:border-dawg focus:ring-2 focus:ring-dawg/20";

// displays the form to add a new opportunity to the tracker
export default function AddOpportunityPage() {
  const { isLoggedIn, ready } = useAuth();
  // get the add function from the tracker context
  const { addOpportunity } = useTracker();
  const [item, setItem] = useState(emptyItem);
  // success message shown after submitting, e.g. "Job added to your tracker!"
  const [message, setMessage] = useState("");

  // handle changes to the form fields
  function handleChange(event) {
    setItem({ ...item, [event.target.name]: event.target.value });
    // hide the success message once the user starts typing again
    setMessage("");
  }

  // handle form submission
  function handleSubmit(event) {
    event.preventDefault();
    console.log("New opportunity:", item);
    // add the opportunity to the tracker
    addOpportunity(item);
    // show the success message
    setMessage(`${item.type} added to your tracker!`);
    // clear the form
    setItem(emptyItem);
    // scroll up so the success message is visible
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // wait until we know whether the user is logged in
  if (!ready) return null;
  if (!isLoggedIn) {
    return <AccessRequired />;
  }

  // render the form
  return (
    <section className="mx-auto min-h-[calc(100vh-4rem)] max-w-4xl px-4 py-10 sm:px-6">
      <Link href="/tracker" className="text-sm font-semibold text-dawg hover:underline">
        &larr; Back to tracker
      </Link>
      <h1 className="mt-5 text-3xl font-bold">Add an opportunity</h1>
      <p className="mt-2 text-neutral-600">
        Track a job, internship, or volunteer role. Fields marked * are required.
      </p>

      {/* success message with a link to the tracker */}
      {message && (
        <div
          role="status"
          className="mt-6 flex flex-col gap-2 rounded-2xl border border-green-200 bg-green-50 px-5 py-4 text-green-800 sm:flex-row sm:items-center sm:justify-between"
        >
          <p className="font-semibold">&#10003; {message}</p>
          <Link href="/tracker" className="font-semibold underline hover:no-underline">
            View in tracker &rarr;
          </Link>
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-7 rounded-2xl border border-black/10 bg-white p-5 shadow-sm sm:p-8">
        <fieldset>
          <legend className="text-lg font-bold">The opportunity</legend>
          <p className="mt-4 text-sm font-medium">Type *</p>
          <div className="mt-2 grid gap-2 sm:grid-cols-3">
            {["Internship", "Job", "Volunteer"].map((type) => (
              <label key={type} className="flex cursor-pointer items-center gap-2 rounded-xl border border-neutral-300 px-4 py-3 text-sm font-medium has-[:checked]:border-dawg has-[:checked]:bg-dawg-light">
                <input
                  type="radio"
                  name="type"
                  value={type}
                  checked={item.type === type}
                  onChange={handleChange}
                  required
                />
                {type}
              </label>
            ))}
          </div>
        </fieldset>

        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          <label className="block text-sm font-medium sm:col-span-2">
            Title *
            <input name="title" value={item.title} onChange={handleChange} required className={inputClass} placeholder="e.g. Software Engineering Intern" />
          </label>
          <label className="block text-sm font-medium">
            Organization *
            <input name="organization" value={item.organization} onChange={handleChange} required className={inputClass} placeholder="Company, lab, or nonprofit" />
          </label>
          <label className="block text-sm font-medium">
            Location
            <input name="location" value={item.location} onChange={handleChange} className={inputClass} placeholder="Athens, GA" />
          </label>
          <label className="block text-sm font-medium">
            Work mode
            <select name="workMode" value={item.workMode} onChange={handleChange} className={inputClass}>
              <option value="">Select a work mode</option>
              <option value="On-site">On-site</option>
              <option value="Hybrid">Hybrid</option>
              <option value="Remote">Remote</option>
            </select>
          </label>
          <label className="block text-sm font-medium">
            Pay
            <input name="pay" value={item.pay} onChange={handleChange} className={inputClass} placeholder="$ / hr or unpaid" />
          </label>
          <label className="block text-sm font-medium">
            Deadline
            <input type="date" name="deadline" value={item.deadline} onChange={handleChange} className={inputClass} />
          </label>
          <label className="block text-sm font-medium sm:col-span-2">
            Application link
            <input type="url" name="applicationLink" value={item.applicationLink} onChange={handleChange} className={inputClass} placeholder="https://" />
          </label>
          <label className="block text-sm font-medium sm:col-span-2">
            Skills wanted
            <input name="skills" value={item.skills} onChange={handleChange} className={inputClass} placeholder="e.g. React, JavaScript, SQL" />
          </label>
          <label className="block text-sm font-medium sm:col-span-2">
            Description
            <textarea name="description" value={item.description} onChange={handleChange} className={`${inputClass} min-h-32`} placeholder="Paste the posting or key details" />
          </label>
        </div>

        <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Link href="/tracker" className="rounded-full border border-neutral-300 px-5 py-2.5 text-center font-semibold hover:bg-neutral-50">
            Cancel
          </Link>
          <button type="submit" className="rounded-full bg-dawg px-5 py-2.5 font-semibold text-white hover:bg-dawg-dark">
            Add to tracker
          </button>
        </div>
      </form>
    </section>
  );
}
