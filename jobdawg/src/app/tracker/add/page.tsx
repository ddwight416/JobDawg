"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import OpportunityForm from "@/components/OpportunityForm";

/** Renders the private add opportunity page */
// after the post works go back to /tracker which reloads the list
export default function AddOpportunityPage() {
  const router = useRouter();

  // render the form for adding an opportunity
  return (
    <section className="mx-auto min-h-[calc(100vh-4rem)] max-w-4xl px-4 py-10 sm:px-6">
      <Link href="/tracker" className="text-sm font-semibold text-dawg hover:underline">
        &larr; Back to tracker
      </Link>
      <h1 className="mt-5 text-3xl font-bold">Add an opportunity</h1>
      <p className="mt-2 text-neutral-600">
        Track a job, internship, or volunteer role. Fields marked * are required.
      </p>

      {/* render the form for adding an opportunity */}
      <div className="mt-7">
        <OpportunityForm
          mode="create"
          onSaved={() => {
            // saved in mongodb so go back to the list
            router.push("/tracker");
            // make sure the tracker renders fresh
            router.refresh();
          }}
          onCancel={() => router.push("/tracker")}
        />
      </div>
    </section>
  );
} // AddOpportunityPage
