import Image from "next/image";
import Link from "next/link";
import { formatDeadline, getOwnerName, type OpportunityData } from "@/lib/opportunityOptions";

/** Renders one job card */
// canEdit is only true for the logged in owner (set in JobList)
export default function JobItem({ job, canEdit = false }: { job: OpportunityData; canEdit?: boolean }) {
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

    <div className="flex flex-col p-6">
      <div className="flex items-start justify-between gap-4">
        <h3 className="text-lg font-semibold text-gray-900">{job.title}</h3>
      </div>

      <p className="mt-2 text-sm text-gray-500">
        {job.organization} &middot; {job.location}
      </p>
      <p className="mt-3 text-sm text-gray-600">{job.description}</p>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-gray-500">
        <span>
          {job.type} &middot; Deadline {formatDeadline(job.deadline)} &middot; Added by {getOwnerName(job)}
        </span>
        {/* only the owner gets edit */}
        {canEdit && (
          <Link
            href={`/tracker/${job._id}/edit`}
            className="rounded-full border border-dawg px-3 py-1 font-semibold text-dawg hover:bg-dawg-light"
          >
            Edit
          </Link>
        )}
      </div>
    </div>
    </div>
  );
} // JobItem

