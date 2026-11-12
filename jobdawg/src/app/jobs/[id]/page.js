import { notFound } from "next/navigation";
import Link from "next/link";
import jobs from "../jobs";

export default async function JobDetailsPage({ params }) {
  const { id } = await params;
  const job = jobs.find((j) => String(j.id) === id);

  if (!job) notFound();

  return (
    <section className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <Link href="/jobs" className="text-sm font-semibold text-dawg hover:underline">
        &larr; Back to opportunities
      </Link>
      <h1 className="mt-5 text-3xl font-bold">{job.title}</h1>
      <p className="mt-2 text-neutral-600">
        {job.organization} • {job.location} • {job.workMode}
      </p>
      <p className="mt-6 leading-relaxed">{job.description}</p>
    </section>
  );
}