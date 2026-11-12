import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { GeminiError } from "@/lib/gemini";
import { getRecommendations, NeedsPreferencesError } from "@/lib/recommendations";

/** The logged in user's gemini curated jobs */

// shared by GET (cached or new) & POST (always new)
async function respond(refresh: boolean) {
  const sess = await auth();
  if (!sess?.user?.id) {
    return NextResponse.json({ message: "Please log in to see your matches." }, { status: 401 });
  } // if

  // get the saved list or ask gemini for a new one
  try {
    const result = await getRecommendations(sess.user.id, { refresh });
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    // 409 so the page knows to show the questionnaire prompt
    if (error instanceof NeedsPreferencesError) {
      return NextResponse.json({ message: error.message, needsPreferences: true }, { status: 409 });
    } // if
    // gemini down or busy
    if (error instanceof GeminiError) {
      return NextResponse.json({ message: error.message }, { status: 503 });
    } // if
    console.error("Loading recommendations failed:", error);
    return NextResponse.json({ message: "Could not load your matches." }, { status: 500 });
  } // catch
} // respond

// GET /api/recommendations returns the saved list or makes one
export async function GET() {
  return respond(false);
} // GET

// POST /api/recommendations asks gemini for a new list
export async function POST() {
  return respond(true);
} // POST
