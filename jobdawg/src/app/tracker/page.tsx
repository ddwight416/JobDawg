import { auth } from "@/auth";
import AccessRequired from "@/components/AccessRequired";
import TrackerClient from "@/components/TrackerClient";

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
  return <TrackerClient userName={session.user.name ?? "Your"} />;
} // TrackerPage
