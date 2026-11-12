"use client";

// OpportunityForm.tsx
import { useState, type ChangeEvent, type FormEvent } from "react";
import {
  OPPORTUNITY_TYPES,
  STATUSES,
  WORK_MODES,
  emptyOpportunityForm,
  type OpportunityData,
  type OpportunityFormValues,
} from "@/lib/opportunityOptions";

/** One form for creating & editing an opportunity */

// props for the form
interface OpportunityFormProps {
  mode: "create" | "edit";
  opportunityId?: string; // needed for edit
  initialValues?: OpportunityFormValues;
  onSaved: (opportunity: OpportunityData) => void;
  onCancel?: () => void;
} // OpportunityFormProps

// styles for the input fields
const inputClass =
  "mt-1 w-full rounded-xl border border-neutral-300 bg-white px-4 py-2.5 outline-none transition focus:border-dawg focus:ring-2 focus:ring-dawg/20";

// opportunity form for creating or editing an opportunity
export default function OpportunityForm({
  mode,
  opportunityId,
  initialValues = emptyOpportunityForm,
  onSaved,
  onCancel,
}: OpportunityFormProps) {
  const isEdit = mode === "edit";

  // state for the fields, error & button
  const [item, setItem] = useState<OpportunityFormValues>(initialValues);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // one handler for every input, the name picks the field
  function handleChange(
    event: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) {
    setItem({ ...item, [event.target.name]: event.target.value });
    setError("");
  } // handleChange

  // handles submit
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); // stop the reload
    setIsSubmitting(true);
    setError("");

    // post to create, put to update
    const url = isEdit ? `/api/opportunities/${opportunityId}` : "/api/opportunities";
    const method = isEdit ? "PUT" : "POST";

    // send the request & handle the response
    try {
      // send the json & await the response
      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(item),
      });

      // read the body
      const data: { message?: string; opportunity?: OpportunityData } =
        await response.json();

      // not ok shows the api's msg
      if (!response.ok || !data.opportunity) {
        setError(data.message ?? `Request failed (${response.status}).`);
        return;
      } // if

      // clear the form after a create & hand the doc to the parent
      if (!isEdit) setItem(emptyOpportunityForm);
      onSaved(data.opportunity);
    } catch (err) {
      console.error(`${method} ${url} failed:`, err);
      setError("Could not reach the server. Please try again.");
    } finally {
      setIsSubmitting(false); // re-enable the button
    } // finally
  } // handleSubmit

  // render the form
  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-black/10 bg-white p-5 shadow-sm sm:p-8"
    >
      {error && (
        <p role="alert" className="mb-5 rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          {error}
        </p>
      )}

      {/* the opportunity type is a radio group */}
      <fieldset>
        <legend className="text-lg font-bold">The opportunity</legend>
        <p className="mt-4 text-sm font-medium">Type *</p>
        <div className="mt-2 grid gap-2 sm:grid-cols-3">
          {OPPORTUNITY_TYPES.map((type) => (
            <label
              key={type}
              className="flex cursor-pointer items-center gap-2 rounded-xl border border-neutral-300 px-4 py-3 text-sm font-medium has-[:checked]:border-dawg has-[:checked]:bg-dawg-light"
            >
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
          <input name="title" value={item.title} onChange={handleChange} required maxLength={120} className={inputClass} placeholder="e.g. Software Engineering Intern" />
        </label>
        <label className="block text-sm font-medium">
          Organization *
          <input name="organization" value={item.organization} onChange={handleChange} required maxLength={120} className={inputClass} placeholder="Company, lab, or nonprofit" />
        </label>
        <label className="block text-sm font-medium">
          Location
          <input name="location" value={item.location} onChange={handleChange} className={inputClass} placeholder="Athens, GA" />
        </label>
        <label className="block text-sm font-medium">
          Work mode
          <select name="workMode" value={item.workMode} onChange={handleChange} className={inputClass}>
            <option value="">Select a work mode</option>
            {WORK_MODES.map((workMode) => (
              <option key={workMode} value={workMode}>
                {workMode}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm font-medium">
          Status
          <select name="status" value={item.status} onChange={handleChange} className={inputClass}>
            {STATUSES.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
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
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="rounded-full border border-neutral-300 px-5 py-2.5 text-center font-semibold hover:bg-neutral-50"
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          disabled={isSubmitting}
          className="rounded-full bg-dawg px-5 py-2.5 font-semibold text-white hover:bg-dawg-dark disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting ? "Saving…" : isEdit ? "Save changes" : "Add to tracker"}
        </button>
      </div>
    </form>
  );
} // OpportunityForm
