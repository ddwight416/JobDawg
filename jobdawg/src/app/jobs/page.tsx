import { auth } from "@/auth";
import connectMongoDB from "@/config/mongodb";
import Opportunity from "@/models/opportunitySchema";
import Joblist from "@/components/JobList";
import { toPlain } from "@/lib/serialize";
import type { OpportunityData } from "@/lib/opportunityOptions";

// always read fresh from mongodb, no cache
export const dynamic = "force-dynamic";

/** Displays the public list of jobs */
export default async function JobsPage() {
  // run both promises at once, who's looking & every opportunity
  const [session, result] = await Promise.all([auth(), loadOpportunities()]);

  return (
    <main className="min-h-screen bg-cream px-6 py-10">
      <div className="mx-auto max-w-5xl">
        <h1 className="text-4xl font-extrabold text-gray-900">Find opportunities</h1>
        <p className="mt-2 text-gray-600">
          Jobs, internships, and volunteer roles in Athens and beyond.
        </p>
        <div className="mt-8">
          {/* error, empty msg, or the list */}
          {result.error ? (
            <p className="rounded-2xl bg-red-50 px-5 py-4 font-semibold text-red-700">{result.error}</p>
          ) : result.jobs.length === 0 ? (
            <p className="text-gray-600">No opportunities have been posted yet.</p>
          ) : (
            <Joblist jobs={result.jobs} currentUserId={session?.user?.id ?? null} />
          )}
        </div>
      </div>
    </main>
  );
} // JobsPage

// reads the db w its own try/catch so an error shows a msg instead of crashing
async function loadOpportunities(): Promise<{ jobs: OpportunityData[]; error?: string }> {
  try {
    await connectMongoDB();
    const docs = await Opportunity.find()
      .populate("owner", "username")
      .sort({ createdAt: -1 })
      .lean();
    return { jobs: toPlain<OpportunityData[]>(docs) };
  } catch (error) {
    console.error("Loading /jobs failed:", error);
    return { jobs: [], error: "Could not load opportunities right now." };
  } // catch
} // loadOpportunities
