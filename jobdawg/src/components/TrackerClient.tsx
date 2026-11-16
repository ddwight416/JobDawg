"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import {
  STATUSES,
  daysUntil,
  formatDeadline,
  type OpportunityData,
  type Status,
} from "@/lib/opportunityOptions";

/** The logged in user's tracker, all of crud happens here */
// read loads on mount, create adds to state, update is the status dropdown, delete asks first

// colors for each status pill
const statusColors: Record<Status, string> = {
  Interested: "bg-neutral-100 text-neutral-700",
  Applied: "bg-blue-50 text-blue-700",
  Interviewing: "bg-amber-50 text-amber-800",
  Offer: "bg-green-50 text-green-700",
  Rejected: "bg-red-50 text-red-700",
}; // statusColors

// children shows under the table (the not interested list)
export default function TrackerClient({ userName, children }: { userName: string; children?: ReactNode }) {
  // state
  const [opportunities, setOpportunities] = useState<OpportunityData[]>([]); // the list
  const [isLoading, setIsLoading] = useState(true); // first load
  const [loadError, setLoadError] = useState(""); // get failed
  const [actionError, setActionError] = useState(""); // put / delete failed
  const [message, setMessage] = useState(""); // green success msg
  const [busyId, setBusyId] = useState<string | null>(null); // row being saved
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0); // bump to refetch on try again
  const [sendingInviteId, setSendingInviteId] = useState<string | null>(null);

  // read, load the list on first render
  useEffect(() => {
    // cancels the request if they leave early so no setState on a gone component
    const controller = new AbortController();

    // loads the user's opportunities
    async function loadOpportunities() {
      setIsLoading(true);
      setLoadError("");
      try {
        // await the fetch
        const response = await fetch("/api/opportunities?mine=true", {
          signal: controller.signal,
          cache: "no-store",
        });
        // await the json

        const data: { opportunities?: OpportunityData[]; message?: string } =
          await response.json();
        // 401 / 500 throws so the catch shows it

        if (!response.ok) {
          throw new Error(data.message ?? `Request failed (${response.status})`);
        } // if
        // put the list in state, table rerenders
        setOpportunities(data.opportunities ?? []);
      } catch (error) {
        if (controller.signal.aborted) return; // left the page so ignore
        console.error("Loading tracker failed:", error);
        setLoadError(error instanceof Error ? error.message : "Could not load your tracker.");
      } finally {
        if (!controller.signal.aborted) setIsLoading(false);
      } // finally
    } // loadOpportunities

    // call it
    loadOpportunities();

    // cleanup on unmount or reloadKey change
    return () => controller.abort();
  }, [reloadKey]); // useEffect


  async function sendCalendarInvite(id: string) {
    setSendingInviteId(id);
    setMessage("");
    setActionError("");

    
    try {
      const response = await fetch(`/api/opportunities/${id}`, {
        method: "POST",
      });
      const data = await response.json();
  
      if (!response.ok) throw new Error(data.message ?? "Could not send invite.");
      setMessage(data.message ?? "Calendar invite sent.");
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Could not send invite.");
    } finally {
      setSendingInviteId(null);
    }
  }

    
  

  // update, change one status from the dropdown
  async function handleStatusChange(id: string, status: Status) {
    // keep the old list in case the server says no
    const previous = opportunities;

    // optimistic update, show the new status right away
    setOpportunities((current) =>
      current.map((item) => (item._id === id ? { ...item, status } : item))
    );
    setBusyId(id);
    setActionError("");
    setMessage("");

    // send the request to the server
    try {
      // only send the field that changed
      const response = await fetch(`/api/opportunities/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const data: { opportunity?: OpportunityData; message?: string } =
        await response.json();
      if (!response.ok || !data.opportunity) {
        throw new Error(data.message ?? `Update failed (${response.status})`);
      } // if

      // swap in what the db saved
      const saved = data.opportunity;
      setOpportunities((current) => current.map((item) => (item._id === id ? saved : item)));
      setMessage(`Status updated to ${status}.`);
    } catch (error) {
      // undo the optimistic change
      console.error("Status update failed:", error);
      setOpportunities(previous);
      setActionError(error instanceof Error ? error.message : "Could not update the status.");
    } finally {
      setBusyId(null);
    } // finally
  } // handleStatusChange

  // delete, remove after they confirm
  async function handleDelete(id: string) {
    setBusyId(id);
    setActionError("");
    setMessage("");

    try {
      // await the delete
      const response = await fetch(`/api/opportunities/${id}`, { method: "DELETE" });
      const data: { message?: string } = await response.json();
      if (!response.ok) {
        throw new Error(data.message ?? `Delete failed (${response.status})`);
      } // if

      // filter it out of state
      const removed = opportunities.find((item) => item._id === id);
      setOpportunities((current) => current.filter((item) => item._id !== id));
      setMessage(`"${removed?.title ?? "Opportunity"}" was deleted.`);
    } catch (error) {
      console.error("Delete failed:", error);
      setActionError(error instanceof Error ? error.message : "Could not delete it.");
    } finally {
      setBusyId(null);
      setConfirmDeleteId(null);
    } // finally
  } // handleDelete

  // counts for the summary row
  const counts = STATUSES.map((status) => ({
    status,
    count: opportunities.filter((item) => item.status === status).length,
  }));

  // render
  return (
    <section className="mx-auto min-h-[calc(100vh-4rem)] max-w-5xl px-4 py-10 sm:px-6">
      {/* header */}
      <div className="flex flex-col gap-5 border-b border-black/10 pb-7 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wider text-dawg">My tracker</p>
          <h1 className="mt-2 text-3xl font-bold">{userName}&rsquo;s opportunities</h1>
          <p className="mt-2 text-neutral-600">
            Keep track of jobs, internships, and volunteer roles in one place.
          </p>
        </div>
        {/* go to the add page */}
        <Link
          href="/tracker/add"
          className="inline-flex w-fit rounded-full bg-dawg px-5 py-2.5 font-semibold text-white hover:bg-dawg-dark"
        >
          Add opportunity
        </Link>
      </div>

      {/* success / error banners */}
      {message && (
        <p role="status" className="mt-6 rounded-2xl border border-green-200 bg-green-50 px-5 py-3 font-semibold text-green-800">
          &#10003; {message}
        </p>
      )}
      {actionError && (
        <p role="alert" className="mt-6 rounded-2xl border border-red-200 bg-red-50 px-5 py-3 font-semibold text-red-700">
          {actionError}
        </p>
      )}

      {/* summary counts per status */}
      {!isLoading && !loadError && opportunities.length > 0 && (
        <ul className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-5">
          {counts.map(({ status, count }) => (
            <li key={status} className="rounded-2xl border border-black/10 bg-white px-4 py-3">
              <p className="text-2xl font-bold">{count}</p>
              <p className="text-sm text-neutral-600">{status}</p>
            </li>
          ))}
        </ul>
      )}

      {/* read, loading, error, empty or the table */}
      {isLoading ? (
        <p className="mt-10 text-center text-neutral-500">Loading your tracker…</p>
      ) : loadError ? (
        <div className="mt-10 text-center">
          <p className="font-semibold text-red-700">{loadError}</p>
          <button
            type="button"
            onClick={() => setReloadKey((key) => key + 1)}
            className="mt-3 rounded-full border border-dawg px-5 py-2 font-semibold text-dawg hover:bg-dawg-light"
          >
            Try again
          </button>
        </div>
      ) : opportunities.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-dashed border-black/20 bg-white px-6 py-12 text-center">
          <p className="text-lg font-semibold">Nothing tracked yet</p>
          <p className="mt-1 text-neutral-600">
            Click &ldquo;Add opportunity&rdquo; to save your first job, internship, or volunteer role.
          </p>
        </div>
      ) : (
        <div className="mt-6 overflow-x-auto rounded-2xl border border-black/10 bg-white">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="bg-dawg-light text-neutral-700">
              <tr>
                <th className="px-5 py-3 font-semibold">Opportunity</th>
                <th className="px-5 py-3 font-semibold">Type</th>
                <th className="px-5 py-3 font-semibold">Location</th>
                <th className="px-5 py-3 font-semibold">Deadline</th>
                <th className="px-5 py-3 font-semibold">Status</th>
                <th className="px-5 py-3 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {/* map each opportunity in state to a table row */}
              {opportunities.map((opportunity) => {
                const days = daysUntil(opportunity.deadline);
                const isBusy = busyId === opportunity._id;
                return (
                  
                  <tr key={opportunity._id} className={`border-t border-black/10 ${isBusy ? "opacity-60" : ""}`}>
                    <td className="px-5 py-4">
                      <p className="font-semibold text-ink">{opportunity.title}</p>
                      <p className="mt-1 text-neutral-500">{opportunity.organization}</p>
                    </td>
                    <td className="px-5 py-4 text-neutral-700">{opportunity.type}</td>
                    <td className="px-5 py-4 text-neutral-700">{opportunity.location || "—"}</td>
                    <td className="px-5 py-4 text-neutral-700">
                      {formatDeadline(opportunity.deadline)}
                      {days !== null && days >= 0 && days <= 7 && (
                        <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">
                          {days === 0 ? "Due today" : `${days}d left`}
                        </span>
                      )}
                      {days !== null && days < 0 && (
                        <span className="ml-2 text-xs text-neutral-400">(passed)</span>
                      )}
                    </td>
                    <td className="px-5 py-4">
                      {/* update the status inline */}
                      <select
                        aria-label={`Status for ${opportunity.title}`}
                        value={opportunity.status}
                        disabled={isBusy}
                        onChange={(event) =>
                          handleStatusChange(opportunity._id, event.target.value as Status)
                        }
                        className={`rounded-full border-0 px-3 py-1 font-medium outline-none focus:ring-2 focus:ring-dawg/30 ${statusColors[opportunity.status]}`}
                      >
                        {STATUSES.map((status) => (
                          <option key={status} value={status}>
                            {status}
                          </option>
                        ))}
                      </select>
                    </td>
                 
                    <td className="px-5 py-4">
                      <div className="flex flex-wrap items-center gap-2">
                        {opportunity.deadline && (
                          <button
                            type="button"
                            onClick={() => sendCalendarInvite(opportunity._id)}
                            disabled={sendingInviteId === opportunity._id}
                            className="whitespace-nowrap rounded-full bg-dawg px-3 py-1 font-semibold text-white hover:bg-dawg-dark disabled:opacity-50"
                          >
                            {sendingInviteId === opportunity._id ? "Sending…" : "Add to Outlook"}
                          </button>
                        )}
                        {confirmDeleteId === opportunity._id ? (
                          <>
                            <span className="text-neutral-600">Delete?</span>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleDelete(opportunity._id)}
                              className="rounded-full bg-red-600 px-3 py-1 font-semibold text-white hover:bg-red-700"
                            >
                              Yes
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="rounded-full border border-neutral-300 px-3 py-1 font-semibold hover:bg-neutral-50"
                            >
                              No
                            </button>
                          </>
                        ) : (
                          <>
                          {/* update w the full form */}
                          <Link
                            href={`/tracker/${opportunity._id}/edit`}
                            className="rounded-full border border-dawg px-3 py-1 font-semibold text-dawg hover:bg-dawg-light"
                          >
                            Edit
                          </Link>
                          {/* delete, ask first */}
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => setConfirmDeleteId(opportunity._id)}
                            className="rounded-full border border-red-300 px-3 py-1 font-semibold text-red-700 hover:bg-red-50"
                          >
                            Delete
                          </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {children}
    </section>
  );
} // TrackerClient
