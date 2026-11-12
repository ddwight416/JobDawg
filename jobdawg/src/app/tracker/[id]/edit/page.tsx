import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { auth } from "@/auth";
import connectMongoDB from "@/config/mongodb";
import Opportunity from "@/models/opportunitySchema";
import EditOpportunityClient from "@/components/EditOpportunityClient";
import { toPlain } from "@/lib/serialize";
import { toFormValues, type OpportunityData } from "@/lib/opportunityOptions";

/** Renders the private edit page */

// loads one opportunity from mongodb, checks the owner, then shows the prefilled form
export default async function EditOpportunityPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  // the id from the url is a promise
  const { id } = await params;

  // await the session, proxy should've caught this already
  const session = await auth();
  if (!session?.user?.id) {
    redirect(`/login?callbackUrl=/tracker/${id}/edit`);
  } // if

  // not a valid mongodb id throws 404
  if (!/^[a-f\d]{24}$/i.test(id)) {
    notFound();
  } // if

  // findById resolves to the doc or null
  await connectMongoDB();
  const doc = await Opportunity.findById(id).lean();
  if (!doc) {
    notFound();
  } // if

  // only the owner can edit
  if (doc.owner.toString() !== session.user.id) {
    return (
      <section className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-xl flex-col items-center justify-center px-4 text-center">
        <p className="text-sm font-semibold uppercase tracking-wider text-dawg">403 · Not allowed</p>
        <h1 className="mt-3 text-3xl font-bold">You can only edit your own opportunities</h1>
        <Link href="/tracker" className="mt-6 rounded-full bg-dawg px-5 py-2.5 font-semibold text-white hover:bg-dawg-dark">
          Back to my tracker
        </Link>
      </section>
    );
  } // if

  // make it plain json for the form
  const opportunity = toPlain<OpportunityData>(doc);

  return (
    <section className="mx-auto min-h-[calc(100vh-4rem)] max-w-4xl px-4 py-10 sm:px-6">
      <Link href="/tracker" className="text-sm font-semibold text-dawg hover:underline">
        &larr; Back to tracker
      </Link>
      <h1 className="mt-5 text-3xl font-bold">Edit opportunity</h1>
      <p className="mt-2 text-neutral-600">
        Update <span className="font-semibold">{opportunity.title}</span> at{" "}
        {opportunity.organization}.
      </p>
      <div className="mt-7">
        <EditOpportunityClient id={opportunity._id} initialValues={toFormValues(opportunity)} />
      </div>
    </section>
  );
} // EditOpportunityPage
