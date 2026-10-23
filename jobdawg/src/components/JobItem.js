
import Image from "next/image"
import Link from "next/link";

export default function JobItem({ job }) {
  return (
  <div className="flex flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
      {job.image && (
        <div className="relative h-40 w-full">
          <Image
            src={job.image}
            alt={job.title}
            fill
            sizes="(min-width: 768px) 50vw, 100vw"
            className="object-cover"
          />
        </div>
      )}

    <div className="flex flex-col rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
      <div className="flex items-start justify-between gap-4">
        <h3 className="text-lg font-semibold text-gray-900">{job.title}</h3>
      </div>

      <p className="mt-2 text-sm text-gray-500">
        {job.organization} * {job.location}
      </p>
      <p className="mt-3 text-sm text-gray-600">{job.description}</p>

      <Link
        href={`/jobs`}
        className="mt-6 w-fit rounded-full bg-dawg px-16 py-3 text-sm font-semibold text-white transition-colors hover:bg-dawg-dark"
      >
        View Details
      </Link>
    </div>
    </div>
  );
}

