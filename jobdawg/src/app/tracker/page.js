"use client";

import Link from "next/link";
import AccessRequired from "@/components/AccessRequired";
import { useAuth } from "@/components/AuthContext";

const opportunities = [
  {
    title: "Software Engineering Intern",
    organization: "Athens Tech Lab",
    type: "Internship",
    location: "Athens, GA",
    deadline: "Oct. 31",
    status: "Applied",
  },
  {
    title: "Frontend Developer",
    organization: "Campus Connect",
    type: "Job",
    location: "Remote",
    deadline: "Nov. 12",
    status: "Interested",
  },
  {
    title: "Volunteer Tutor",
    organization: "Athens-Clarke County Library",
    type: "Volunteer",
    location: "Athens, GA",
    deadline: "Nov. 20",
    status: "Interviewing",
  },
];

export default function TrackerPage() {
  const { isLoggedIn, ready } = useAuth();

  // wait until we know whether the user is logged in
  if (!ready) return null;
  if (!isLoggedIn) {
    return <AccessRequired />;
  }

  return (
    <section className="mx-auto min-h-[calc(100vh-4rem)] max-w-5xl px-4 py-10 sm:px-6">
      <div className="flex flex-col gap-5 border-b border-black/10 pb-7 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wider text-dawg">
            My tracker
          </p>
          <h1 className="mt-2 text-3xl font-bold">Your opportunities</h1>
          <p className="mt-2 text-neutral-600">
            Keep track of jobs, internships, and volunteer roles in one place.
          </p>
        </div>
        <Link
          href="/tracker/add"
          className="inline-flex w-fit rounded-full bg-dawg px-5 py-2.5 font-semibold text-white hover:bg-dawg-dark"
        >
          Add opportunity
        </Link>
      </div>

      <div className="mt-6 overflow-x-auto rounded-2xl border border-black/10 bg-white">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="bg-dawg-light text-neutral-700">
            <tr>
              <th className="px-5 py-3 font-semibold">Opportunity</th>
              <th className="px-5 py-3 font-semibold">Type</th>
              <th className="px-5 py-3 font-semibold">Location</th>
              <th className="px-5 py-3 font-semibold">Deadline</th>
              <th className="px-5 py-3 font-semibold">Status</th>
            </tr>
          </thead>
          <tbody>
            {opportunities.map((opportunity) => (
              <tr key={opportunity.title} className="border-t border-black/10">
                <td className="px-5 py-4">
                  <p className="font-semibold text-ink">{opportunity.title}</p>
                  <p className="mt-1 text-neutral-500">{opportunity.organization}</p>
                </td>
                <td className="px-5 py-4 text-neutral-700">{opportunity.type}</td>
                <td className="px-5 py-4 text-neutral-700">{opportunity.location}</td>
                <td className="px-5 py-4 text-neutral-700">{opportunity.deadline}</td>
                <td className="px-5 py-4">
                  <span className="rounded-full bg-dawg-light px-3 py-1 font-medium text-dawg">
                    {opportunity.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
