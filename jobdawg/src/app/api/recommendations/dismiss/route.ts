import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { GeminiError } from "@/lib/gemini";
import { dismissRecommendation } from "@/lib/recommendations";

/** POST /api/recommendations/dismiss, not interested in a curated job */
// takes it off the list for good & sends back the new jobs that fill its place
export async function POST(request: NextRequest) {
  const sess = await auth();
  if (!sess?.user?.id) {
    return NextResponse.json({ message: "Please log in." }, { status: 401 });
  } // if

  // which recommendation they passed on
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

  // remove it from the list & refill the list with new recommendations
  try {
    const added = await dismissRecommendation(sess.user.id, recommendationId);
    return NextResponse.json({ added }, { status: 200 });
  } catch (error) {
    // it's already gone from the list, only the refill failed
    if (error instanceof GeminiError) {
      return NextResponse.json({ added: [], message: error.message }, { status: 200 });
    } // if
    console.error("POST /api/recommendations/dismiss failed:", error);
    return NextResponse.json({ message: "Could not remove that job." }, { status: 500 });
  } // catch
} // POST
