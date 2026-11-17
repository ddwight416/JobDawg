import connectMongoDB from "@/config/mongodb";
import User from "@/models/userSchema";
import Opportunity from "@/models/opportunitySchema";
import { generateRecommendations, jobKey, RECOMMENDATION_COUNT } from "@/lib/gemini";
import { toPlain } from "@/lib/serialize";
import type { PreferencesData, RecommendationData } from "@/lib/preferenceOptions";

/** Loads (or makes) a user's curated jobs */

// extra jobs kept past the ones shown, so not interested swaps one in right away
export const SPARE_COUNT = 2;

// how many dismissed jobs we remember, & how many of those show in preferences to unhide
const DISMISSED_LIMIT = 200;
const HIDDEN_LIMIT = 50;
const POSTING_LINK_VERSION = 2;

// one gemini call per user at a time, a double fetch (react strict mode, two tabs) shares it
const inFlight = new Map<string, Promise<RecommendationData[]>>();

// top ups after not interested run one at a time per user so two quick clicks don't double up
const topUps = new Map<string, Promise<unknown>>();

// NeedsPreferencesError
export class NeedsPreferencesError extends Error {} 

// stored recommendation is the same as the one we send to the client, except it doesn't have the tracked flag
type StoredRecommendation = Omit<RecommendationData, "tracked">;

// marks which ones are still in the tracker (they could've deleted it there)
async function withTrackedFlags(userId: string, recs: StoredRecommendation[]): Promise<RecommendationData[]> {
  const ids = recs.map((rec) => rec.opportunityId).filter(Boolean);
  const statuses = new Map<string, string>();
  if (ids.length > 0) {
    const docs = await Opportunity.find({ _id: { $in: ids }, owner: userId }).select("_id status").lean();
    docs.forEach((doc) => statuses.set(doc._id.toString(), doc.status));
  } // if
  return recs.map((rec) => ({
    ...rec,
    opportunityId: rec.opportunityId ? String(rec.opportunityId) : null,
    tracked: Boolean(rec.opportunityId && statuses.has(String(rec.opportunityId))),
    saved: rec.opportunityId ? statuses.get(String(rec.opportunityId)) === "Interested" : false,
    applied: rec.opportunityId ? statuses.get(String(rec.opportunityId)) === "Applied" : false,
  }));
} // withTrackedFlags

/** Returns the saved list, or asks gemini when there isn't one (or refresh is true) */
// the list has a couple of spares past the ones shown (SPARE_COUNT)
export async function getRecommendations(
  userId: string,
  { refresh = false }: { refresh?: boolean } = {}
): Promise<{ recommendations: RecommendationData[]; generatedAt: string | null }> {
  await connectMongoDB();
  const user = await User.findById(userId)
    .select("preferences recommendations recommendationsGeneratedAt recommendationLinkVersion dismissedJobs")
    .lean();

  // check that they filled out their preferences first or gemini will just return random jobs
  if (!user?.preferences?.completedAt) {
    throw new NeedsPreferencesError("Fill out your preferences first.");
  } // if

  // cached list, no gemini call
  if (!refresh && user.recommendationLinkVersion === POSTING_LINK_VERSION && user.recommendations.length > 0) {
    return {
      recommendations: await withTrackedFlags(userId, toPlain(user.recommendations)),
      generatedAt: user.recommendationsGeneratedAt?.toISOString() ?? null,
    };
  } // if

  // share a call that's already running
  let pending = inFlight.get(userId);
  if (!pending) {
    // a refresh skips what they've passed on & what's on screen now
    const exclude = [...(user.dismissedJobs ?? []), ...(refresh ? user.recommendations.map(jobKey) : [])];
    pending = (async () => {
      const fresh = await generateRecommendations(toPlain<PreferencesData>(user.preferences), {
        count: RECOMMENDATION_COUNT + SPARE_COUNT,
        exclude,
      });
      await User.updateOne(
        { _id: userId },
        {
          $set: {
            recommendations: fresh,
            recommendationsGeneratedAt: new Date(),
            recommendationLinkVersion: POSTING_LINK_VERSION,
          },
        }
      );
      return fresh.map((rec) => ({ ...rec, tracked: false }));
    })().finally(() => inFlight.delete(userId));
    inFlight.set(userId, pending);
  } // if

  return { recommendations: await pending, generatedAt: new Date().toISOString() };
} // getRecommendations

/** Not interested: drops the job, remembers it, & tops the list back up */
// returns the new jobs added to the end of the list
export async function dismissRecommendation(userId: string, recommendationId: string): Promise<RecommendationData[]> {
  await connectMongoDB();
  const user = await User.findById(userId).select("recommendations").lean();
  const rec = user?.recommendations.find((item) => item.id === recommendationId);
  if (!rec) return [];

  // take it out & remember it, the key keeps gemini from suggesting it, the copy lets them unhide it
  await User.updateOne(
    { _id: userId },
    {
      $pull: { recommendations: { id: recommendationId } },
      $push: {
        dismissedJobs: { $each: [jobKey(rec)], $slice: -DISMISSED_LIMIT },
        hiddenJobs: { $each: [{ ...rec, opportunityId: null }], $slice: -HIDDEN_LIMIT },
      },
    }
  );

  // wait for any top up already running, then see if we still need more
  const previous = topUps.get(userId) ?? Promise.resolve();
  const run = previous.catch(() => undefined).then(() => topUp(userId));
  topUps.set(userId, run);
  try {
    return await run;
  } finally {
    if (topUps.get(userId) === run) topUps.delete(userId);
  } // finally
} // dismissRecommendation

// fills the list back up once the spares are used, so a gemini call covers a few not interested clicks
async function topUp(userId: string): Promise<RecommendationData[]> {
  const user = await User.findById(userId).select("preferences recommendations dismissedJobs").lean();
  if (!user?.preferences?.completedAt) return [];
  if (user.recommendations.length > RECOMMENDATION_COUNT) return []; // still has a spare
  const missing = RECOMMENDATION_COUNT + SPARE_COUNT - user.recommendations.length;

  const fresh = await generateRecommendations(toPlain<PreferencesData>(user.preferences), {
    count: missing,
    exclude: [...(user.dismissedJobs ?? []), ...user.recommendations.map(jobKey)],
  });
  const added = fresh.slice(0, missing);
  await User.updateOne(
    { _id: userId },
    {
      $push: { recommendations: { $each: added } },
      $set: { recommendationLinkVersion: POSTING_LINK_VERSION },
    }
  );
  return added.map((rec) => ({ ...rec, tracked: false }));
} // topUp

/** Unhide: puts a hidden job back at the top of their list & lets gemini suggest it again */
export async function restoreRecommendation(userId: string, recommendationId: string): Promise<RecommendationData | null> {
  await connectMongoDB();
  const user = await User.findById(userId).select("hiddenJobs").lean();
  const rec = user?.hiddenJobs?.find((item) => item.id === recommendationId);
  if (!rec) return null;

  const job = toPlain<StoredRecommendation>(rec);
  await User.updateOne(
    { _id: userId },
    {
      $pull: { hiddenJobs: { id: recommendationId }, dismissedJobs: jobKey(job) },
      $push: { recommendations: { $each: [job], $position: 0 } },
    }
  );
  return { ...job, tracked: false };
} // restoreRecommendation
