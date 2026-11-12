import { auth } from "@/auth";
import AccessRequired from "@/components/AccessRequired";
import TrackerClient from "@/components/TrackerClient";
import HiddenJobs from "@/components/HiddenJobs";
import connectMongoDB from "@/config/mongodb";
import User from "@/models/userSchema";
import { toPlain } from "@/lib/serialize";
import type { RecommendationData } from "@/lib/preferenceOptions";

// the not interested list changes as they hide jobs
export const dynamic = "force-dynamic";

/** Renders the private tracker page */
// second check since proxy alr does it
export default async function TrackerPage() {
  // await the session promise on the server
  const session = await auth();

  // no session shows the sign in card
  if (!session?.user) {
    return <AccessRequired />;
  } // if

  // logged in render s the list
  return (
    <TrackerClient userName={session.user.name ?? "Your"}>
      <HiddenJobs initialJobs={await loadHiddenJobs(session.user.id)} />
    </TrackerClient>
  );
} // TrackerPage

// the jobs they hit not interested on, newest first, a db error just shows none
async function loadHiddenJobs(userId: string): Promise<RecommendationData[]> {
  try {
    await connectMongoDB();
    const user = await User.findById(userId).select("hiddenJobs").lean();
    return toPlain<RecommendationData[]>(user?.hiddenJobs ?? []).reverse();
  } catch (error) {
    console.error("Loading hidden jobs failed:", error);
    return [];
  } // catch
} // loadHiddenJobs
