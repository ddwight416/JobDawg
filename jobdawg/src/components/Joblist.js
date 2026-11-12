import JobItem from "./JobItem";

//prints the list of jobs on to the page
export default function JobList({ jobs }) {
  return (
    <div className="grid gap-6 md:grid-cols-2">
      {jobs.map((job) => (
        <JobItem key={job.id} job={job} />
      ))}
    </div>
  );
}