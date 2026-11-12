import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import connectMongoDB from "@/config/mongodb";
import User from "@/models/userSchema";
import PreferencesForm from "@/components/PreferencesForm";
import { toPlain } from "@/lib/serialize";
import { toPreferencesFormValues, type PreferencesData } from "@/lib/preferenceOptions";

// always read the latest answers
export const dynamic = "force-dynamic";

/** The questionnaire, first time after sign in or later to change the answers */
export default async function PreferencesPage() {
  // proxy already checks, this is the second check
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login?callbackUrl=/preferences");
  } // if

  // connect to the database and get their preferences
  await connectMongoDB();
  const user = await User.findById(session.user.id).select("preferences").lean();
  const prefs = user?.preferences ? toPlain<PreferencesData>(user.preferences) : null;
  const isFirstTime = !prefs;

  // render the form with their current answers
  return (
    <section className="mx-auto min-h-[calc(100vh-4rem)] max-w-3xl px-4 py-10 sm:px-6">
      {!isFirstTime && (
        <Link href="/" className="text-sm font-semibold text-dawg hover:underline">
          &larr; Back to my matches
        </Link>
      )}
      <p className="mt-5 text-sm font-semibold uppercase tracking-wider text-dawg">
        {isFirstTime ? "Welcome to JobDawg" : "Your preferences"}
      </p>
      <h1 className="mt-2 text-3xl font-bold">
        {isFirstTime
          ? `Let's find your next opportunity, ${session.user.name ?? "Dawg"}`
          : "Update your experience & job preferences"}
      </h1>
      <p className="mt-2 text-neutral-600">
        {isFirstTime
          ? "Answer a few quick questions and we'll use AI to curate jobs, internships, and volunteer roles that fit you. It takes about a minute."
          : "Change any answer and we'll curate a fresh list of jobs for you. Fields marked * are required."}
      </p>
      <div className="mt-7">
        <PreferencesForm initialValues={toPreferencesFormValues(prefs)} isFirstTime={isFirstTime} />
      </div>
    </section>
  );
} // PreferencesPage
