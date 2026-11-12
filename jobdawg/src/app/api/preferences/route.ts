import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import connectMongoDB from "@/config/mongodb";
import User from "@/models/userSchema";
import { validatePreferences } from "@/lib/preferenceOptions";

/** The logged in user's questionnaire answers */

// GET /api/preferences
export async function GET() {
  const sess = await auth();
  if (!sess?.user?.id) {
    return NextResponse.json({ message: "Please log in." }, { status: 401 });
  } // if

  // connect & then run the query
  try {
    await connectMongoDB();
    const user = await User.findById(sess.user.id).select("preferences").lean();
    return NextResponse.json({ preferences: user?.preferences ?? null }, { status: 200 });
  } catch (error) {
    console.error("GET /api/preferences failed:", error);
    return NextResponse.json({ message: "Could not load your preferences." }, { status: 500 });
  } // catch
} // GET

// PUT /api/preferences saves (or replaces) the answers
export async function PUT(request: NextRequest) {
  const sess = await auth();
  if (!sess?.user?.id) {
    return NextResponse.json({ message: "Please log in to save your preferences." }, { status: 401 });
  } // if

  // read the JSON body msg
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: "Request body must be JSON." }, { status: 400 });
  } // try

  // validate the answers
  const { data, errors } = validatePreferences(body);
  if (!data) {
    return NextResponse.json({ message: errors[0], errors }, { status: 400 });
  } // if

  try {
    await connectMongoDB();

    // new answers mean the old matches are stale, the homepage makes new ones
    const updated = await User.findByIdAndUpdate(
      sess.user.id,
      {
        $set: {
          preferences: { ...data, completedAt: new Date() },
          recommendations: [],
          recommendationsGeneratedAt: null,
        },
      },
      { returnDocument: "after", runValidators: true }
    )
      .select("preferences")
      .lean();

    // error if the user was not found
    if (!updated) {
      return NextResponse.json({ message: "Account not found." }, { status: 404 });
    } // if

    // return the new answers
    return NextResponse.json(
      { message: "Preferences saved.", preferences: updated.preferences },
      { status: 200 }
    );
  } catch (error) {
    console.error("PUT /api/preferences failed:", error);
    return NextResponse.json({ message: "Could not save your preferences." }, { status: 500 });
  } // catch
} // PUT
