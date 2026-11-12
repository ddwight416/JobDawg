import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import connectMongoDB from "@/config/mongodb";
import Opportunity from "@/models/opportunitySchema";
import { validateOpportunity } from "@/lib/validateOpportunity";

/** Handles the CRUD ops for opportunities */

// [id] is a dynamic route that awaits promise
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const onlyMine = searchParams.get("mine") === "true";
  const type = searchParams.get("type");

  // valoidate the query param
  try {
    // build the filter from the query string
    const filter: Record<string, unknown> = {};
    if (type) filter.type = type;

    // update the filter to only include the logged-in user's opportunities if "mine" is true
    if (onlyMine) {
      const sess = await auth();
      if (!sess?.user?.id) {
        return NextResponse.json({ message: "Please log in to see your tracker." }, { status: 401 });
      } // if
      filter.owner = sess.user.id;
    } else {
      // the public list leaves out jobs applied to from ai matches, those are only in that person's tracker
      filter.source = { $ne: "recommended" };
    } // else

    // connect & then run the query
    await connectMongoDB();
    const opportunities = await Opportunity.find(filter).populate("owner", "username").sort({ createdAt: -1 }).lean();

    // hope for 200 OK and return the list of opportunities
    return NextResponse.json({ opportunities }, { status: 200 });
  } catch (error) {
    // the promise rejected
    console.error("GET /api/opportunities failed:", error);
    return NextResponse.json({ message: "Could not load opportunities." }, { status: 500 });
  } // catch
} // GET

/** Handles POST requests to create a new opportunity */
export async function POST(request: NextRequest) {
  
  // only logged-in users may create
  const sess = await auth();
  if (!sess?.user?.id) {
    return NextResponse.json(
      { message: "You must be logged in to add an opportunity." },
      { status: 401 }
    );
  } // if

  // read the JSON body msg
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: "Request body must be JSON." }, { status: 400 });
  } // try

  // validate any problem
  const { data, errors } = validateOpportunity(body, "create");

  // if any errors return 400
  if (errors.length > 0) {
    return NextResponse.json({ message: errors[0], errors }, { status: 400 });
  } // if

  try {
    // connect to the db and create the new opportunity with the logged in user
    await connectMongoDB();

    // create the new opportunity and set the owner to the logged-in user
    const created = await Opportunity.create({ ...data, owner: sess.user.id });

    // populate the owner field with the username and return the new opportunity
    const opportunity = await Opportunity.findById(created._id)
      .populate("owner", "username")
      .lean();

    // return 201 created with the new opportunity
    return NextResponse.json(
      { message: "Opportunity added.", opportunity },
      { status: 201 }
    ); // return
  } catch (error) {
    console.error("POST /api/opportunities failed:", error);
    return NextResponse.json({ message: "Could not save the opportunity." }, { status: 500 });
  } // try
}  // POST
