"use client";

import { useRouter } from "next/navigation";
import OpportunityForm from "./OpportunityForm";
import type { OpportunityFormValues } from "@/lib/opportunityOptions";

/** Client wrapper for the edit form */
// server components can't pass functions to client ones so this holds the router & callbacks
export default function EditOpportunityClient({
  id,
  initialValues,
}: {
  id: string;
  initialValues: OpportunityFormValues;
}) {
  const router = useRouter();

  // the form handles the save & cancel and we need to route back to the tracker 
  return (
    <OpportunityForm
      mode="edit"
      opportunityId={id}
      initialValues={initialValues}
      onSaved={() => {
        // put worked so go back to the tracker w fresh data
        router.push("/tracker");
        router.refresh();
      }}
      onCancel={() => router.push("/tracker")}
    />
  );
} // EditOpportunityClient
