import Image from "next/image";
import Link from "next/link";
import { auth } from "@/auth";
import connectMongoDB from "@/config/mongodb";
import User from "@/models/userSchema";
import CuratedJobs from "@/components/CuratedJobs";

// the logged in homepage depends on the user's answers
export const dynamic = "force-dynamic";

/** Renders the splash page, or the curated jobs once they're logged in */
// await auth() to decide where get started goes, tracker or signup
export default async function SplashPage() {
  const session = await auth();
  const isLoggedIn = Boolean(session?.user);

  // logged in users get their homepage instead of the splash
  if (session?.user?.id) {
    return <LoggedInHome userId={session.user.id} userName={session.user.name ?? "Dawg"} />;
  } // if

  // the background image is a photo of the UGA Arch
  return (
    <section className="relative flex min-h-[calc(100vh-4rem)] items-center justify-center overflow-hidden">
      {/* the arch is centered so it stays in view on any screen */}

      {/* image path */}
      <Image
        src="/images/arch-steps.jpg"
        alt="The UGA Arch on North Campus"
        fill
        priority
        sizes="100vw"
        className="object-cover object-[center_20%] contrast-125 grayscale"
      />


      {/* white fog on the left fading into Georgia red on the bottom right */}
      <div className="absolute inset-0 bg-gradient-to-br from-white/85 via-white/50 to-dawg/55" />


      {/* the content in the middle of the splash page */}
      <div className="relative z-10 mx-auto flex max-w-2xl flex-col items-center px-4 py-16 text-center">

        {/* the georgia bulldog logo */}
        <Image
          src="/images/bulldog.png"
          alt="Georgia Bulldog logo"
          width={470}
          height={404}
          priority
          className="h-auto w-32 drop-shadow-md sm:w-36"
        />

        {/* the JobDawg title */}
        <h1 className="mt-6 text-6xl font-extrabold tracking-tight sm:text-7xl">
          Job<span className="text-dawg">Dawg</span>
        </h1>

        {/* the subtitle */}
        <p className="mt-5 max-w-md text-lg text-neutral-900">
          Find and track jobs, internships, and opportunities in Athens and
          beyond.
        </p>

        {/* the welcome description about the app */}
        <p className="mt-4 max-w-lg rounded-2xl bg-white/70 px-5 py-3 text-sm leading-relaxed text-neutral-700 shadow-sm backdrop-blur-sm sm:text-base">
          Welcome to JobDawg! Built for UGA students, it keeps every job,
          internship, and volunteer role you find in one place so you can track
          deadlines, follow each application, and see how your skills match.
        </p>

        {/* the "Get Started" button */}
        <Link
          href={isLoggedIn ? "/tracker" : "/signup"}
          className="mt-8 rounded-full bg-dawg px-8 py-3 font-semibold text-white shadow-lg transition-colors hover:bg-dawg-dark"
        >
          Get Started &rarr;
        </Link>
      </div>

      {/* the photo credit in the bottom right corner */}
      <p className="absolute bottom-2 right-3 z-10 text-[10px] text-white/80">
        Photo: &ldquo;DSC_6027&rdquo; by goingstuckey, CC BY-NC-SA 2.0, via Flickr
      </p>
    </section>
  );
} // SplashPage

/** Homepage for logged in users */
async function LoggedInHome({ userId, userName }: { userId: string; userName: string }) {
  // did they do the questionnaire yet?
  let hasPreferences = true;
  try {
    await connectMongoDB();
    const user = await User.findById(userId).select("preferences.completedAt").lean();
    hasPreferences = Boolean(user?.preferences?.completedAt);
  } catch (error) {
    // let CuratedJobs show the error instead
    console.error("Loading homepage preferences failed:", error);
  } // catch

  // render the homepage with either the curated jobs or the questionnaire prompt
  return (
    <section className="mx-auto min-h-[calc(100vh-4rem)] max-w-5xl px-4 py-10 sm:px-6">
      <div className="border-b border-black/10 pb-7">
        <p className="text-sm font-semibold uppercase tracking-wider text-dawg">Home</p>
        <h1 className="mt-2 text-3xl font-bold">Welcome back, {userName}</h1>
        <p className="mt-2 text-neutral-600">
          Jobs picked for you, plus everything you&rsquo;re tracking in{" "}
          <Link href="/tracker" className="font-semibold text-dawg hover:underline">
            My tracker
          </Link>
          .
        </p>
      </div>

      <div className="mt-8">
        {hasPreferences ? (
          <CuratedJobs />
        ) : (
          // prompt new users to fill out the questionnaire
          <div className="rounded-2xl border border-dawg/20 bg-white px-6 py-10 text-center shadow-sm">
            <p className="text-sm font-semibold uppercase tracking-wider text-dawg">One quick step</p>
            <h2 className="mt-2 text-2xl font-bold">Tell us what you&rsquo;re looking for</h2>
            <p className="mx-auto mt-3 max-w-md text-neutral-600">
              Answer a few questions about your experience and job preferences and we&rsquo;ll curate a list of jobs you can apply to right from here.
            </p>
            <Link
              href="/preferences?welcome=1"
              className="mt-6 inline-block rounded-full bg-dawg px-7 py-3 font-semibold text-white hover:bg-dawg-dark"
            >
              Start the questionnaire &rarr;
            </Link>
          </div>
        )}
      </div>
    </section>
  );
} // LoggedInHome
