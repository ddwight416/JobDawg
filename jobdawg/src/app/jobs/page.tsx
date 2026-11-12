import { auth } from "@/auth";
import connectMongoDB from "@/config/mongodb";
import User from "@/models/userSchema";
import Link from "next/link";
import CuratedJobs from "@/components/CuratedJobs";

// always read fresh from mongodb, no cache
export const dynamic = "force-dynamic";

/** Displays the ai picked jobs */
export default async function JobsPage() {
  // who's looking, & whether they've done the questionnaire
  const session = await auth();
  const userId = session?.user?.id ?? null;
  const hasPreferences = userId ? await loadHasPreferences(userId) : false;

  // the page
  return (
    <main className="min-h-screen bg-cream px-6 py-10">
      <div className="mx-auto max-w-5xl">
        <h1 className="text-4xl font-extrabold text-gray-900">Find opportunities</h1>
        <p className="mt-2 text-gray-600">
          Jobs, internships, and volunteer roles in Athens and beyond.
        </p>
        {/* the ai layer, curated jobs once they've done the questionnaire */}
        <div className="mt-8">
          {hasPreferences ? (
            <CuratedJobs />
          ) : (
            <div className="rounded-2xl border border-dawg/20 bg-white px-6 py-8 text-center shadow-sm">
              <p className="text-sm font-semibold uppercase tracking-wider text-dawg">AI matches</p>
              <h2 className="mt-2 text-2xl font-bold">Get jobs picked for you</h2>
              <p className="mx-auto mt-3 max-w-md text-neutral-600">
                {userId
                  ? "Answer a few questions (or drop in your resume) and AI will curate jobs you can apply to right from here."
                  : "Log in and answer a few questions, and AI will curate jobs you can apply to right from here."}
              </p>
              <Link
                href={userId ? "/preferences?welcome=1" : "/login?callbackUrl=/jobs"}
                className="mt-6 inline-flex items-center justify-center rounded-full bg-dawg px-7 py-3 font-semibold text-white hover:bg-dawg-dark"
              >
                {userId ? "Start the questionnaire →" : "Log in →"}
              </Link>
            </div>
          )}
        </div>
      </div>
    </main>
  );
} // JobsPage

// did they do the questionnaire? a db error just hides the ai picks
async function loadHasPreferences(userId: string): Promise<boolean> {
  try {
    await connectMongoDB();
    const user = await User.findById(userId).select("preferences.completedAt").lean();
    return Boolean(user?.preferences?.completedAt);
  } catch (error) {
    console.error("Loading preferences for /jobs failed:", error);
    return false;
  } // catch
} // loadHasPreferences
