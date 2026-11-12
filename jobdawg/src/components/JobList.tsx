import JobItem from "./JobItem";
import { getOwnerId, type OpportunityData } from "@/lib/opportunityOptions";

/** Renders the grid of job cards */
// currentUserId is null when logged out so only owners see edit
export default function JobList({
  jobs,
  currentUserId = null,
}: {
  jobs: OpportunityData[];
  currentUserId?: string | null;
}) {
  return (
    <div className="grid gap-6 md:grid-cols-2">
      {jobs.map((job) => (
        <JobItem
          key={job._id}
          job={job}
          canEdit={currentUserId !== null && getOwnerId(job) === currentUserId}
        />
      ))}
    </div>
  );
} // JobList
