import {
  OPPORTUNITY_TYPES,
  WORK_MODES,
  type OpportunityKind,
  type WorkMode,
} from "@/lib/opportunityOptions";

/** Shared option lists, types & validation for the onboarding questionnaire */

// how much experience the user has
export const EXPERIENCE_LEVELS = [
  "No experience yet",
  "Some (class projects, clubs)",
  "1 internship or part-time job",
  "2+ internships or jobs",
  "1+ years full-time",
] as const;

// where they are in school
export const SCHOOL_YEARS = [
  "Freshman",
  "Sophomore",
  "Junior",
  "Senior",
  "Graduate student",
  "Recent graduate",
] as const;

// industries they might want to work in
export const INDUSTRIES = [
  "Technology",
  "Finance",
  "Healthcare",
  "Education",
  "Marketing & Media",
  "Engineering",
  "Government & Nonprofit",
  "Research",
  "Retail & Hospitality",
  "Other",
] as const;

// when they can work
export const AVAILABILITY = [
  "Part-time during the semester",
  "Full-time",
  "Summer only",
  "Flexible",
] as const;

// the cleaned up version of the above for saving on the user
export type ExperienceLevel = (typeof EXPERIENCE_LEVELS)[number];
export type SchoolYear = (typeof SCHOOL_YEARS)[number];
export type Industry = (typeof INDUSTRIES)[number];
export type Availability = (typeof AVAILABILITY)[number];

// the cleaned prefs we save on the user
export interface PreferencesData {
  experienceLevel: ExperienceLevel;
  schoolYear: SchoolYear;
  major: string;
  skills: string[];
  experienceSummary: string;
  roles: string;
  opportunityTypes: OpportunityKind[];
  workModes: WorkMode[];
  industries: Industry[];
  locations: string;
  availability: Availability | "";
  payExpectation: string;
  completedAt?: string | Date | null;
} // PreferencesData

// what the questionnaire keeps in useState
export interface PreferencesFormValues {
  experienceLevel: ExperienceLevel | "";
  schoolYear: SchoolYear | "";
  major: string;
  skills: string; // comma separated
  experienceSummary: string;
  roles: string;
  opportunityTypes: OpportunityKind[];
  workModes: WorkMode[];
  industries: Industry[];
  locations: string;
  availability: Availability | "";
  payExpectation: string;
} // PreferencesFormValues

// blank questionnaire for brand new users
export const emptyPreferencesForm: PreferencesFormValues = {
  experienceLevel: "",
  schoolYear: "",
  major: "",
  skills: "",
  experienceSummary: "",
  roles: "",
  opportunityTypes: [],
  workModes: [],
  industries: [],
  locations: "Athens, GA",
  availability: "",
  payExpectation: "",
}; // emptyPreferencesForm

// turns saved prefs back into form values so they can edit them
export function toPreferencesFormValues(
  prefs: Partial<PreferencesData> | null | undefined
): PreferencesFormValues {
  if (!prefs) return emptyPreferencesForm;
  return {
    experienceLevel: prefs.experienceLevel ?? "",
    schoolYear: prefs.schoolYear ?? "",
    major: prefs.major ?? "",
    skills: (prefs.skills ?? []).join(", "),
    experienceSummary: prefs.experienceSummary ?? "",
    roles: prefs.roles ?? "",
    opportunityTypes: prefs.opportunityTypes ?? [],
    workModes: prefs.workModes ?? [],
    industries: prefs.industries ?? [],
    locations: prefs.locations ?? "",
    availability: prefs.availability ?? "",
    payExpectation: prefs.payExpectation ?? "",
  };
} // toPreferencesFormValues

// is the value one of the allowed strings?
function isOneOf<T extends string>(list: readonly T[], value: unknown): value is T {
  return typeof value === "string" && (list as readonly string[]).includes(value);
} // isOneOf

// keeps only the allowed values from an array, no dupes
function pickAllowed<T extends string>(list: readonly T[], value: unknown): T[] {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.filter((item): item is T => isOneOf(list, item)))];
} // pickAllowed

// trims a string field
function cleanString(value: unknown, max: number): string {
  if (value === undefined || value === null) return "";
  return String(value).trim().slice(0, max);
} // cleanString

/** Validates the questionnaire body for PUT /api/preferences */
export function validatePreferences(body: unknown): {
  data: PreferencesData | null;
  errors: string[];
} {
  // body has to be a json obj
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return { data: null, errors: ["Request body must be a JSON object."] };
  } // if

  const input = body as Record<string, unknown>;
  const errors: string[] = [];

  // required pick lists
  if (!isOneOf(EXPERIENCE_LEVELS, input.experienceLevel)) {
    errors.push("Please choose your experience level.");
  } // if
  if (!isOneOf(SCHOOL_YEARS, input.schoolYear)) {
    errors.push("Please choose your year in school.");
  } // if

  // at least one kind of opportunity
  const opportunityTypes = pickAllowed(OPPORTUNITY_TYPES, input.opportunityTypes);
  if (opportunityTypes.length === 0) {
    errors.push("Pick at least one type of opportunity.");
  } // if

  // what roles they want, the most important answer for matching
  const roles = cleanString(input.roles, 300);
  if (!roles) errors.push("Tell us what kinds of roles you're looking for.");

  // availability is optional but has to be known
  const availability =
    input.availability === "" || input.availability === undefined
      ? ""
      : isOneOf(AVAILABILITY, input.availability)
        ? input.availability
        : null;
  if (availability === null) errors.push("Unknown availability option.");

  // skills can be "React, SQL" or ["React", "SQL"]
  const rawSkills = Array.isArray(input.skills)
    ? input.skills
    : String(input.skills ?? "").split(",");
  const skills = rawSkills
    .map((skill) => String(skill).trim().slice(0, 40))
    .filter(Boolean)
    .slice(0, 25);

  // check the rest of the string fields
  if (errors.length > 0) return { data: null, errors };

  //  return the cleaned up prefs
  return {
    data: {
      experienceLevel: input.experienceLevel as ExperienceLevel,
      schoolYear: input.schoolYear as SchoolYear,
      major: cleanString(input.major, 120),
      skills,
      experienceSummary: cleanString(input.experienceSummary, 1500),
      roles,
      opportunityTypes,
      workModes: pickAllowed(WORK_MODES, input.workModes),
      industries: pickAllowed(INDUSTRIES, input.industries),
      locations: cleanString(input.locations, 200),
      availability: availability as Availability | "",
      payExpectation: cleanString(input.payExpectation, 60),
    },
    errors,
  };
} // validatePreferences

/** One AI-curated job the homepage shows */
export interface RecommendationData {
  id: string;
  title: string;
  organization: string;
  location: string;
  type: OpportunityKind;
  workMode: WorkMode | "";
  pay: string;
  applicationLink: string;
  description: string;
  skills: string[];
  matchReason: string;
  opportunityId?: string | null; // set once they apply & it's in the tracker
  tracked?: boolean; // computed by the api, true while it's still in the tracker
  saved?: boolean; // in the tracker as Interested
  applied?: boolean; // in the tracker as Applied
} // RecommendationData

/** True when the link is our google jobs search for the role instead of the posting itself, so the button can say so */
export function isRoleSearchLink(link: string): boolean {
  return link.startsWith("https://www.google.com/search?");
} // isRoleSearchLink
