import {
  OPPORTUNITY_TYPES,
  WORK_MODES,
  STATUSES,
  SOURCES,
  type OpportunityKind,
  type WorkMode,
  type Status,
  type Source,
} from "@/lib/opportunityOptions";

/** Validates the body for POST & PUT opportunities */

// the cleaned-up opportunity data & any errors
export interface CleanOpportunity {
  type?: OpportunityKind;
  title?: string;
  organization?: string;
  location?: string;
  workMode?: WorkMode | "";
  pay?: string;
  deadline?: Date | null;
  applicationLink?: string;
  skills?: string[];
  description?: string;
  status?: Status;
  image?: string;
  source?: Source;
} // CleanOpportunity

// the result of validation including cleaned data & errors
export interface ValidationResult {
  data: CleanOpportunity;
  errors: string[];
} // ValidationResult

// is the value one of the allowed strings?
function isOneOf<T extends string>(list: readonly T[], value: unknown): value is T {
  return typeof value === "string" && (list as readonly string[]).includes(value);
} // isOneOf

// trims a string field or undefined if not sent
function cleanString(value: unknown, max = 500): string | undefined {
  if (value === undefined || value === null) return undefined;
  return String(value).trim().slice(0, max);
} // cleanString

// checks every field & collects errors
export function validateOpportunity(
  body: unknown,
  mode: "create" | "update"
): ValidationResult {
  const errors: string[] = [];
  const data: CleanOpportunity = {};

  // body has to be a json obj
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return { data, errors: ["Request body must be a JSON object."] };
  } // if

  // the body is a json object, so we can treat it as a record
  const input = body as Record<string, unknown>;
  const isCreate = mode === "create";

  // type is internship, job or volunteer
  if (input.type !== undefined || isCreate) {
    if (isOneOf(OPPORTUNITY_TYPES, input.type)) data.type = input.type;
    else errors.push(`Type must be one of: ${OPPORTUNITY_TYPES.join(", ")}.`);
  } // if

  // title & org are required
  for (const field of ["title", "organization"] as const) {
    if (input[field] !== undefined || isCreate) {
      const value = cleanString(input[field], 120);
      if (value) data[field] = value;
      else errors.push(`${field === "title" ? "Title" : "Organization"} is required.`);
    } // if
  } // for

  // optional text fields
  const location = cleanString(input.location, 120);
  if (location !== undefined) data.location = location;
  const pay = cleanString(input.pay, 60);
  if (pay !== undefined) data.pay = pay;
  const description = cleanString(input.description, 4000);
  if (description !== undefined) data.description = description;

  // work mode has to be known or empty
  if (input.workMode !== undefined) {
    if (input.workMode === "" || isOneOf(WORK_MODES, input.workMode)) {
      data.workMode = input.workMode as WorkMode | "";
    } else {
      errors.push(`Work mode must be one of: ${WORK_MODES.join(", ")}.`);
    } // else
  } // if

  // empty or null clears the deadline, otherwise it has to be a real date
  if (input.deadline !== undefined) {
    if (input.deadline === "" || input.deadline === null) {
      data.deadline = null;
    } else {
      const date = new Date(String(input.deadline));
      if (Number.isNaN(date.getTime())) errors.push("Deadline must be a valid date.");
      else data.deadline = date;
    } // else
  } // if

  // link has to start w http or https
  const link = cleanString(input.applicationLink, 500);
  if (link !== undefined) {
    if (link === "" || /^https?:\/\//i.test(link)) data.applicationLink = link;
    else errors.push("Application link must start with http:// or https://");
  } // if

  // skills can be "React, SQL" or ["React", "SQL"]
  if (input.skills !== undefined) {
    const raw = Array.isArray(input.skills)
      ? input.skills
      : String(input.skills).split(",");
    data.skills = raw
      .map((skill) => String(skill).trim())
      .filter(Boolean)
      .slice(0, 20);
  } // if

  // status for the tracker
  if (input.status !== undefined) {
    if (isOneOf(STATUSES, input.status)) data.status = input.status;
    else errors.push(`Status must be one of: ${STATUSES.join(", ")}.`);
  } // if

  // optional image & source
  const image = cleanString(input.image, 500);
  if (image !== undefined) data.image = image;
  if (input.source !== undefined) {
    if (isOneOf(SOURCES, input.source)) data.source = input.source;
    else errors.push("Unknown source.");
  } // if

  // an empty update is a mistake
  if (!isCreate && errors.length === 0 && Object.keys(data).length === 0) {
    errors.push("Send at least one field to update.");
  } // if

  return { data, errors };
} // validateOpportunity
