import crypto from "crypto";
import { OPPORTUNITY_TYPES, WORK_MODES, type OpportunityKind, type WorkMode } from "@/lib/opportunityOptions";
import {
  AVAILABILITY,
  EXPERIENCE_LEVELS,
  INDUSTRIES,
  SCHOOL_YEARS,
  type PreferencesData,
  type PreferencesFormValues,
  type RecommendationData,
} from "@/lib/preferenceOptions";

/** Asks Gemini for a curated list of jobs based on the questionnaire */

// tried in order, the next one is used if a model is busy or out of quota
const DEFAULT_MODELS = ["gemini-3.8-flash", "gemini-3.1-flash-lite", "gemini-3.5-flash-lite"];

// a normal answer takes 2-8s, so a call stuck past this moves on to the next model
const REQUEST_TIMEOUT_MS = 20_000;
// searching the web first takes longer, so a searching call gets more time
const SEARCH_TIMEOUT_MS = 40_000;

export const RECOMMENDATION_COUNT = 8;
// one call per list on purpose

// the list has a couple of spares past the ones shown (SPARE_COUNT)
type StoredRecommendation = Omit<RecommendationData, "tracked">;

// a message the ui can show as is
export class GeminiError extends Error {} // GeminiError

// the json shape gemini has to answer with
const responseSchema = {
  type: "ARRAY",
  items: {
    type: "OBJECT",
    properties: {
      title: { type: "STRING" },
      organization: { type: "STRING" },
      location: { type: "STRING" },
      type: { type: "STRING", enum: [...OPPORTUNITY_TYPES] },
      workMode: { type: "STRING", enum: [...WORK_MODES, "Unknown"] },
      pay: { type: "STRING" },
      applicationLink: { type: "STRING" },
      description: { type: "STRING" },
      skills: { type: "ARRAY", items: { type: "STRING" } },
      matchReason: { type: "STRING" },
    },
    required: ["title", "organization", "location", "type", "applicationLink", "description", "matchReason"],
  },
}; // responseSchema

const LINK_RULE_SEARCH =
  "- Use Google Search to find real postings that are open right now. applicationLink must be the exact URL of that specific job posting, copied from the search result source. Do not link to a company homepage, careers homepage, job-board homepage, or search-results page. Never invent a URL; skip the opportunity if you cannot find a direct posting.";

// turns the answers into the prompt, exclude is jobs they've already seen or passed on
function buildPrompt(prefs: PreferencesData, count: number, exclude: string[]): string {
  const list = (items: string[]) => (items.length > 0 ? items.join(", ") : "no preference");
  const skip =
    exclude.length > 0
      ? `\n- They've already seen or passed on these, so don't suggest them or anything else at the same organizations: ${exclude
          .slice(-60)
          .map((key) => key.replace("|", " at "))
          .join("; ")}.`
      : "";
  return `You are a career advisor for JobDawg, a job board for University of Georgia (UGA) students in Athens, GA.
Recommend ${count} opportunities that fit this student. Today is ${new Date().toDateString()}.

Student profile:
- Year in school: ${prefs.schoolYear}
- Major / field: ${prefs.major || "not given"}
- Experience level: ${prefs.experienceLevel}
- Past experience: ${prefs.experienceSummary || "not given"}
- Skills: ${list(prefs.skills)}
- Roles they want: ${prefs.roles}
- Opportunity types: ${list(prefs.opportunityTypes)}
- Work modes: ${list(prefs.workModes)}
- Industries: ${list(prefs.industries)}
- Preferred locations: ${prefs.locations || "Athens, GA or remote"}
- Availability: ${prefs.availability || "not given"}
- Pay expectation: ${prefs.payExpectation || "not given"}

Rules:
- Only recommend real organizations that actually hire for roles like this (companies, UGA departments, labs, nonprofits, government). Mix well-known employers with Georgia / Athens-area ones when they fit.
- Only use the opportunity types the student picked.
- Match role requirements to the student's actual work experience, not just their year in school. For "No experience yet", recommend internships, apprenticeships, trainee, assistant, or entry-level roles that require no prior professional experience. For "Some (class projects, clubs)", prioritize internships and entry-level roles; do not treat coursework or clubs as years of professional experience. For "1 internship or part-time job", recommend internships and junior/entry-level roles whose required experience is no greater than that. For "2+ internships or jobs", consider junior roles and roles explicitly open to early-career applicants; do not assume these experiences equal several years of full-time work. For "1+ years full-time", use the stated experience summary and only recommend roles whose minimum requirements it plausibly meets.
- Never recommend senior, staff, principal, lead, manager, director, or architect roles to students with no experience, only coursework/clubs, or one internship/part-time job. Do not recommend any role requiring more years of relevant experience than the student has. When requirements are unclear, choose a clearly junior or entry-level opening.
${LINK_RULE_SEARCH}
- title is a specific role name, under 80 characters.
- pay is a realistic estimate like "$18-22/hr" or "Unpaid", or an empty string if unknown.
- workMode is On-site, Hybrid, Remote, or Unknown.
- description is 1-2 sentences on what the role involves.
- matchReason is one sentence, written to the student ("you"), on why it fits their answers.
- skills lists 3-5 skills the role wants.
- No duplicate organizations.${skip}`;
} // buildPrompt

// one call to one model, returns the raw json text parts is the prompt plus any file (a resume pdf), schema is the json shape it has to answer with search turns on gemini's google search tool so it can look up real postings
async function callModel(
  model: string,
  apiKey: string,
  parts: object[],
  schema: object,
  { search = false }: { search?: boolean } = {}
): Promise<{ text: string; groundingUrls: string[] }> {
  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify({
        contents: [{ role: "user", parts }],
        ...(search ? { tools: [{ google_search: {} }] } : {}),
        generationConfig: {
          responseMimeType: "application/json",
          responseSchema: schema,
          temperature: 0.7,
          // thinking first tripled the wait (about 17s vs 7s for 8 jobs) w no better picks
          thinkingConfig: { thinkingLevel: "low" },
        },
      }),
      signal: AbortSignal.timeout(search ? SEARCH_TIMEOUT_MS : REQUEST_TIMEOUT_MS),
    }
  );

  // gemini's error messages are in the json body, not the http status
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const reason = data?.error?.message ?? `HTTP ${response.status}`;
    throw Object.assign(new Error(`${model}: ${reason}`), { status: response.status });
  } // if

  // the answer is in the first candidate's text parts
  const candidate = data?.candidates?.[0];
  const text: string = (candidate?.content?.parts ?? [])
    .map((part: { text?: string }) => part.text ?? "")
    .join("");
  if (!text) throw new Error(`${model}: empty response`);
  const groundingUrls: string[] = (candidate?.groundingMetadata?.groundingChunks ?? [])
    .map((chunk: { web?: { uri?: string } }) => chunk.web?.uri ?? "")
    .filter(Boolean);
  return { text, groundingUrls };
} // callModel

// trims a field gemini sent
function clean(value: unknown, max: number): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
} // clean

// path pieces that only mean "our careers site", not one posting
const GENERIC_PATH_PARTS = new Set([
  "careers", "career", "jobs", "job", "join", "join-us", "joinus", "work-with-us", "workwithus", "opportunities",
  "employment", "students", "student", "university", "internships", "internship", "early-careers", "earlycareers",
  "apply", "search", "openings", "positions", "home", "index.html", "careers.html", "career.html", "jobs.html",
  "job.html", "employment.html", "openings.html", "stu", "postings", "en", "en-us", "us",
]);

// true when a link is a careers homepage or a handshake/job board front page instead of one posting
export function isGenericLink(link: string): boolean {
  try {
    const url = new URL(link);
    const parts = url.pathname.toLowerCase().split("/").filter(Boolean);
    return parts.length === 0 || parts.every((part) => GENERIC_PATH_PARTS.has(part));
  } catch {
    return true;
  } // catch
} // isGenericLink

// only accept a URL that Gemini returned as a source from its Google Search grounding
function isGroundedLink(link: string, groundingUrls: string[]): boolean {
  function normalize(value: string): string {
    const url = new URL(value);
    url.hash = "";
    if (url.pathname.length > 1) url.pathname = url.pathname.replace(/\/+$/, "");
    return url.href;
  } // normalize
  try {
    const normalized = normalize(link);
    return groundingUrls.some((source) => {
      try {
        return normalize(source) === normalized;
      } catch {
        return false;
      } // catch
    });
  } catch {
    return false;
  } // catch
} // isGroundedLink

// a company name boiled down so "Mailchimp (Intuit)", "The Mailchimp Co." & "mailchimp" all match
export function normalizeOrg(name: string): string {
  return name
    .toLowerCase()
    .replace(/\(.*?\)/g, " ") // drop "(Intuit)"
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9 ]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^the /, "") // "the" only at the start
    .replace(/( (inc|llc|ltd|corp|corporation|company|co|group|holdings))+$/, ""); // endings only, "co op" stays
} // normalizeOrg

// the key used to spot the same job twice, "title|company"
export function jobKey(job: { title: string; organization: string }): string {
  return `${job.title.toLowerCase().replace(/\s+/g, " ").trim()}|${normalizeOrg(job.organization)}`;
} // jobKey

// checks every item gemini sent & drops the bad ones
function parseRecommendations(
  text: string,
  groundingUrls: string[],
  prefs: PreferencesData,
  count: number
): StoredRecommendation[] {
  let raw: unknown;
  try {
    // strip ``` fences just in case
    raw = JSON.parse(text.replace(/^```(?:json)?\s*|\s*```$/g, ""));
  } catch {
    throw new Error("Gemini did not return valid JSON");
  } // catch
  
  // gemini's schema is an array of objects, but it can return a single object or a string if it got confused
  if (!Array.isArray(raw)) throw new Error("Gemini did not return a list");

  // keep track of what we've seen to avoid duplicates
  const seen = new Set<string>();
  const results: StoredRecommendation[] = [];

  // loop through the raw items
  for (const item of raw) {
    if (typeof item !== "object" || item === null) continue;
    const rec = item as Record<string, unknown>;

    // the title & organization are required
    const title = clean(rec.title, 120);
    const organization = clean(rec.organization, 120);
    if (!title || !organization) continue;

    // skip duplicate roles
    const key = jobKey({ title, organization });
    if (seen.has(key)) continue;

    // type has to be one they asked for, fall back to their first pick
    const type: OpportunityKind = (OPPORTUNITY_TYPES as readonly string[]).includes(rec.type as string)
      ? (rec.type as OpportunityKind)
      : prefs.opportunityTypes[0] ?? "Job";

    const workMode: WorkMode | "" = (WORK_MODES as readonly string[]).includes(rec.workMode as string)
      ? (rec.workMode as WorkMode)
      : "";

    // only accept a specific posting URL backed by Google Search grounding
    let link = clean(rec.applicationLink, 500);
    try {
      const url = new URL(link);
      if (url.protocol !== "https:" && url.protocol !== "http:") link = "";
    } catch {
      link = "";
    } // catch
    const directLink = link && !isGenericLink(link) && isGroundedLink(link, groundingUrls) ? link : "";
    if (!directLink) continue;
    seen.add(key);

    results.push({
      id: crypto.randomUUID(),
      title,
      organization,
      location: clean(rec.location, 120),
      type,
      workMode,
      pay: clean(rec.pay, 60),
      applicationLink: directLink,
      description: clean(rec.description, 600),
      skills: Array.isArray(rec.skills)
        ? rec.skills.map((skill) => clean(skill, 40)).filter(Boolean).slice(0, 6)
        : [],
      matchReason: clean(rec.matchReason, 300),
      opportunityId: null,
    });
  } // for

  return results.slice(0, count);
} // parseRecommendations

// the api key, or a message the ui can show
function apiKeyOrThrow(): string {
  const apiKey = process.env.GEMINI_KEY || process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new GeminiError("Job matching isn't set up yet (missing GEMINI_KEY).");
  } // if
  return apiKey;
} // apiKeyOrThrow

// models to try, GEMINI_MODEL first
function modelList(): string[] {
  return [...new Set([process.env.GEMINI_MODEL, ...DEFAULT_MODELS].filter(Boolean) as string[])];
} // modelList

/** Gets fresh curated jobs, tries each model until one works */
// exclude is "title|organization" keys they've already seen or passed on
export async function generateRecommendations(
  prefs: PreferencesData,
  { count = RECOMMENDATION_COUNT, exclude = [] }: { count?: number; exclude?: string[] } = {}
): Promise<StoredRecommendation[]> {
  const apiKey = apiKeyOrThrow();
  const seen = new Set(exclude);
  // nothing else from a company they've seen or passed on either
  const seenOrgs = new Set(exclude.map((key) => normalizeOrg(key.split("|")[1] ?? "")).filter(Boolean));
  let lastError: unknown;

  const attempts = modelList();

  let searchTimedOut = false;
  let searchUnavailable = false;
  let quotaExceeded = false;
  for (const model of attempts) {
    if (searchTimedOut) break;
    try {
      // asks for a couple extra since repeats get dropped below
      const prompt = buildPrompt(prefs, count + 2, exclude);
      const { text, groundingUrls } = await callModel(
        model,
        apiKey,
        [{ text: prompt }],
        responseSchema,
        { search: true }
      );
      // drop anything they've seen, & keep one job per organization
      const fresh = parseRecommendations(text, groundingUrls, prefs, count + 2).filter((rec) => {
        const org = normalizeOrg(rec.organization);
        if (seen.has(jobKey(rec)) || seenOrgs.has(org)) return false;
        seenOrgs.add(org);
        return true;
      });
      if (fresh.length > 0) return fresh.slice(0, count);
      lastError = new Error(`${model}: no verified direct job postings`);
    } catch (error) {
      // busy, out of quota, retired or bad output, try the next model
      console.warn(
        "Gemini recommendation attempt failed (with search):",
        error instanceof Error ? error.message : error
      );
      if (error instanceof Error) {
        const status =
          "status" in error && typeof error.status === "number" ? error.status : undefined;
        if (status === 429 || /quota exceeded|rate limit/i.test(error.message)) {
          quotaExceeded = true;
          lastError = error;
          break;
        }
        if (error.name === "TimeoutError") searchTimedOut = true;
        if (
          /google search|grounding/i.test(error.message) &&
          /not available|not supported|not enabled|permission|billing|quota/i.test(error.message)
        ) {
          searchUnavailable = true;
        }
      }
      lastError = error;
    } // catch
  } // for

  console.error("Every Gemini model failed:", lastError);
  if (quotaExceeded) {
    throw new GeminiError(
      "Gemini API quota is exhausted (HTTP 429). Check https://ai.dev/rate-limit and your plan or billing at https://aistudio.google.com/docs/rate-limits. Wait for the quota to reset or increase your API limits, then try again."
    );
  } // if
  const searchAccess =
    searchUnavailable ||
    (lastError instanceof Error &&
      /google search|grounding/i.test(lastError.message) &&
      /not available|not supported|not enabled|permission|billing|quota/i.test(lastError.message));
  const noVerifiedPostings = lastError instanceof Error && /no verified direct job postings/i.test(lastError.message);
  throw new GeminiError(
    searchAccess
      ? "Direct job-posting search isn't available for this Gemini API key. Enable billing and Google Search access to get verified posting links."
      : noVerifiedPostings
        ? "We couldn't find verified direct job-posting links for these matches. Try refreshing in a minute."
      : "We couldn't curate jobs right now. Gemini may be busy, so try again in a minute."
  );
} // generateRecommendations

// the json shape for reading a resume, enums match the questionnaire
const resumeSchema = {
  type: "OBJECT",
  properties: {
    schoolYear: { type: "STRING", enum: [...SCHOOL_YEARS, "Unknown"] },
    expectedGraduation: { type: "STRING" },
    major: { type: "STRING" },
    skills: { type: "ARRAY", items: { type: "STRING" } },
    experienceLevel: { type: "STRING", enum: [...EXPERIENCE_LEVELS] },
    experienceSummary: { type: "STRING" },
    roles: { type: "STRING" },
    opportunityTypes: { type: "ARRAY", items: { type: "STRING", enum: [...OPPORTUNITY_TYPES] } },
    industries: { type: "ARRAY", items: { type: "STRING", enum: [...INDUSTRIES] } },
    locations: { type: "STRING" },
    availability: { type: "STRING", enum: [...AVAILABILITY, "Unknown"] },
  },
  required: ["skills", "experienceLevel", "experienceSummary", "roles"],
}; // resumeSchema

// works the year in school out from a YYYY-MM graduation, the school year runs aug to may
// gemini kept getting this off by one so it's done here
function schoolYearFrom(graduation: unknown, now = new Date()): PreferencesFormValues["schoolYear"] {
  const match = typeof graduation === "string" ? graduation.match(/^(\d{4})-(\d{1,2})/) : null;
  if (!match) return "";
  const year = Number(match[1]);
  const month = Number(match[2]);
  // a december grad finishes w the school year that ends the next may
  const gradSchoolYearEnd = month >= 8 ? year + 1 : year;
  const thisSchoolYearEnd = now.getMonth() + 1 >= 8 ? now.getFullYear() + 1 : now.getFullYear();
  const yearsLeft = gradSchoolYearEnd - thisSchoolYearEnd;
  if (yearsLeft < 0) return "Recent graduate";
  return (["Senior", "Junior", "Sophomore"] as const)[yearsLeft] ?? "Freshman";
} // schoolYearFrom

// keeps only allowed values
function allowed<T extends string>(list: readonly T[], value: unknown): T[] {
  return Array.isArray(value) ? [...new Set(value.filter((item): item is T => (list as readonly string[]).includes(item)))] : [];
} // allowed

/** Reads a resume (pdf or plain text) into questionnaire answers they can still edit */
// only fields the resume actually answers come back, the rest stay as they are
export async function parseResume(file: { mimeType: string; base64?: string; text?: string }): Promise<Partial<PreferencesFormValues>> {
  const apiKey = apiKeyOrThrow();
  const instructions = `Read this student's resume and fill in a job-preferences questionnaire for JobDawg, a job board for University of Georgia students. Today is ${new Date().toDateString()}.
- expectedGraduation: their (expected) graduation as YYYY-MM, or an empty string if it isn't there.
- schoolYear: Graduate student if they're in a grad program, otherwise your best guess (we check it against expectedGraduation).
- major: their major or field of study.
- skills: up to 15 concrete skills (languages, tools, software, certifications).
- experienceLevel: pick the closest option from their jobs and internships.
- experienceSummary: 2-4 sentences, written as the student ("I ..."), covering their jobs, internships, projects, and clubs.
- roles: the kinds of roles their resume points toward, comma separated, like "software engineering, data analysis".
- opportunityTypes and industries: only if the resume makes them clear, otherwise empty.
- locations: only if the resume states where they want to work, otherwise empty.
- availability: "Unknown" unless the resume says.`;
  const parts: object[] = [{ text: instructions }];
  if (file.base64) parts.push({ inline_data: { mime_type: file.mimeType, data: file.base64 } });
  else parts.push({ text: `Resume:\n${file.text ?? ""}` });

  let lastError: unknown;
  for (const model of modelList()) {
    try {
      const { text: responseText } = await callModel(model, apiKey, parts, resumeSchema);
      const raw = JSON.parse(responseText) as Record<string, unknown>;
      const text = (value: unknown, max: number) => (typeof value === "string" ? value.trim().slice(0, max) : "");
      const values: Partial<PreferencesFormValues> = {};
      // grad students keep that, everyone else is worked out from their graduation date
      const fromDate = schoolYearFrom(raw.expectedGraduation);
      if (raw.schoolYear === "Graduate student") values.schoolYear = "Graduate student";
      else if (fromDate) values.schoolYear = fromDate;
      else if ((SCHOOL_YEARS as readonly string[]).includes(raw.schoolYear as string)) {
        values.schoolYear = raw.schoolYear as PreferencesFormValues["schoolYear"];
      } // else if
      if ((EXPERIENCE_LEVELS as readonly string[]).includes(raw.experienceLevel as string)) {
        values.experienceLevel = raw.experienceLevel as PreferencesFormValues["experienceLevel"];
      } // if
      if ((AVAILABILITY as readonly string[]).includes(raw.availability as string)) {
        values.availability = raw.availability as PreferencesFormValues["availability"];
      } // if
      const skills = Array.isArray(raw.skills) ? raw.skills.map((skill) => text(skill, 40)).filter(Boolean).slice(0, 15) : [];
      if (skills.length > 0) values.skills = skills.join(", ");
      for (const [field, max] of [["major", 120], ["experienceSummary", 1500], ["roles", 300], ["locations", 200]] as const) {
        const value = text(raw[field], max);
        if (value) values[field] = value;
      } // for
      const opportunityTypes = allowed(OPPORTUNITY_TYPES, raw.opportunityTypes);
      if (opportunityTypes.length > 0) values.opportunityTypes = opportunityTypes;
      const industries = allowed(INDUSTRIES, raw.industries);
      if (industries.length > 0) values.industries = industries;
      return values;
    } catch (error) {
      console.warn("Gemini resume attempt failed:", error instanceof Error ? error.message : error);
      lastError = error;
    } // catch
  } // for
  console.error("Every Gemini model failed to read the resume:", lastError);
  throw new GeminiError("We couldn't read that resume right now. Try again, or fill the form in yourself.");
} // parseResume
