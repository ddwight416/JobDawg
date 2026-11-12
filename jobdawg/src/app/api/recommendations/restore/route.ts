import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { restoreRecommendation } from "@/lib/recommendations";

/** POST /api/recommendations/restore unhides a job they hit not interested on */
// the job comes from their own saved hidden list, not the client
export async function POST(request: NextRequest) {
  const sess = await auth();
  if (!sess?.user?.id) {
    return NextResponse.json({ message: "Please log in." }, { status: 401 });
  } // if

  // which hidden job to bring back
  let body: { recommendationId?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: "Request body must be JSON." }, { status: 400 });
  } // try
  const recommendationId = String(body.recommendationId ?? "");
  if (!recommendationId) {
    return NextResponse.json({ message: "Missing recommendationId." }, { status: 400 });
  } // if

  // try to restore the job
  try {
    const job = await restoreRecommendation(sess.user.id, recommendationId);
    if (!job) {
      return NextResponse.json({ message: "That job isn't hidden anymore." }, { status: 404 });
    } // if
    return NextResponse.json({ job, message: `"${job.title}" is back in your matches.` }, { status: 200 });
  } catch (error) {
    console.error("POST /api/recommendations/restore failed:", error);
    return NextResponse.json({ message: "Could not unhide that job." }, { status: 500 });
  } // catch
} // POST
