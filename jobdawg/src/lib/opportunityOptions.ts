/** Shared option lists for opportunities */


// the types of opportunities we track
export const OPPORTUNITY_TYPES = ["Internship", "Job", "Volunteer"] as const;
export const WORK_MODES = ["On-site", "Hybrid", "Remote"] as const;
export const STATUSES = [
  "Interested",
  "Applied",
  "Interviewing",
  "Offer",
  "Rejected",
] as const;
export const SOURCES = ["manual", "recommended"] as const; // recommended = applied from a curated match

// the default status for new opportunities
export type OpportunityKind = (typeof OPPORTUNITY_TYPES)[number];
export type WorkMode = (typeof WORK_MODES)[number];
export type Status = (typeof STATUSES)[number];
export type Source = (typeof SOURCES)[number];

// json shape the api sends
export interface OpportunityData {
  _id: string;
  owner: string | { _id: string; username: string };
  type: OpportunityKind;
  title: string;
  organization: string;
  location: string;
  workMode: WorkMode | "";
  pay: string;
  deadline: string | null;
  applicationLink: string;
  skills: string[];
  description: string;
  status: Status;
  image: string;
  source: Source;
  createdAt: string;
  updatedAt: string;
} // OpportunityData

// what the form keeps in useState
export interface OpportunityFormValues {
  type: OpportunityKind | "";
  title: string;
  organization: string;
  location: string;
  workMode: WorkMode | "";
  pay: string;
  deadline: string; // "YYYY-MM-DD" from the date input
  applicationLink: string;
  skills: string; // comma separated "React, SQL, Figma"
  description: string;
  status: Status;
} // OpportunityFormValues

// the default values for a new opportunity form
export const emptyOpportunityForm: OpportunityFormValues = {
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
  status: "Interested",
}; // emptyOpportunityForm

// gets the owner id whether or not owner was populated
export function getOwnerId(opportunity: Pick<OpportunityData, "owner">): string {
  return typeof opportunity.owner === "string"
    ? opportunity.owner
    : opportunity.owner._id;
} // getOwnerId

// gets the owner's username or a fallback
export function getOwnerName(opportunity: Pick<OpportunityData, "owner">): string {
  return typeof opportunity.owner === "string"
    ? "a JobDawg user"
    : opportunity.owner.username;
} // getOwnerName

// turns an iso date string into a human-readable date, or "—" if invalid
export function formatDeadline(deadline: string | Date | null | undefined): string {
  if (!deadline) return "—";
  const date = new Date(deadline);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC", // stored at midnight utc so don't shift the day
  });
} // formatDeadline

// days left til the deadline or null, for the due badges
export function daysUntil(deadline: string | Date | null | undefined): number | null {
  if (!deadline) return null;
  const due = new Date(deadline);
  if (Number.isNaN(due.getTime())) return null;
  const now = new Date();
  const todayUtc = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const dueUtc = Date.UTC(due.getUTCFullYear(), due.getUTCMonth(), due.getUTCDate());
  return Math.round((dueUtc - todayUtc) / 86_400_000);
} // daysUntil

// turns api data back into form values for editing
export function toFormValues(opportunity: OpportunityData): OpportunityFormValues {
  return {
    type: opportunity.type,
    title: opportunity.title,
    organization: opportunity.organization,
    location: opportunity.location ?? "",
    workMode: opportunity.workMode ?? "",
    pay: opportunity.pay ?? "",
    deadline: opportunity.deadline ? opportunity.deadline.slice(0, 10) : "",
    applicationLink: opportunity.applicationLink ?? "",
    skills: (opportunity.skills ?? []).join(", "),
    description: opportunity.description ?? "",
    status: opportunity.status,
  };
} // toFormValues
