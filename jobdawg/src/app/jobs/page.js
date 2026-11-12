"use client";

import { useEffect, useState } from "react";
import JobList from "@/components/Joblist";
import ErrorMessage from "@/components/ErrorMessage";
import { fetchJSON } from "@/lib/api";

export default function JobsPage() {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  //loading the jobs
  
  async function loadJobs() {
    setLoading(true);
    setError("");
    try {
      const data = await fetchJSON("/data/jobs.json");
      setJobs(data);
    } catch (err) {
      console.warn(err);
      setError("We could not load opportunities right now.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadJobs();
  }, []);

  return (
    <section className="mx-auto min-h-[calc(100vh-4rem)] max-w-5xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-bold">Find opportunities</h1>
      <p className="mt-2 text-neutral-600">
        Jobs, internships, and volunteer roles in Athens and beyond.
      </p>

      <div className="mt-8">
        {loading && <p className="text-neutral-500">Loading opportunities…</p>}
        {error && <ErrorMessage message={error} onRetry={loadJobs} />}
        {!loading && !error && jobs.length === 0 && <p>No opportunities yet.</p>}
        {!loading && !error && jobs.length > 0 && <JobList jobs={jobs} />}
      </div>
    </section>
  );
}