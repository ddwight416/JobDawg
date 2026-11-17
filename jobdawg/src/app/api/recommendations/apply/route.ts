import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import connectMongoDB from "@/config/mongodb";
import User from "@/models/userSchema";
import Opportunity from "@/models/opportunitySchema";
import { cancelJobReminder } from "@/lib/email";

/** POST /api/recommendations/apply puts a curated job in the tracker as Applied */
// the job data comes from the saved list on the server, not the client, so it can't be faked
export async function POST(request: NextRequest) {
  const sess = await auth();
  if (!sess?.user?.id) {
    return NextResponse.json({ message: "Please log in to track this job." }, { status: 401 });
  } // if
  const userId = sess.user.id;

  // which recommendation they clicked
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

  // find the recommendation in the user's saved list and add it to the tracker
  try {
    await connectMongoDB();
    const user = await User.findById(userId).select("recommendations").lean();
    const rec = user?.recommendations.find((item) => item.id === recommendationId);
    if (!rec) {
      return NextResponse.json(
        { message: "That match is out of date. Refresh your matches and try again." },
        { status: 404 }
      );
    } // if

    // already in the tracker, just make sure it says applied
    if (rec.opportunityId) {
      const existing = await Opportunity.findOne({ _id: rec.opportunityId, owner: userId });
      if (existing) {
        if (existing.status === "Interested") {
          existing.status = "Applied";
          await existing.save();
          if (existing.reminderEmailId) {
            try {
              await cancelJobReminder(existing.reminderEmailId);
              existing.reminderEmailId = null;
              await existing.save();
            } catch (error) {
              console.error("Could not cancel applied job reminder:", error);
            }
          }
        } // if
        return NextResponse.json(
          { message: `"${existing.title}" is already in your tracker.`, opportunityId: existing._id.toString(), alreadyTracked: true },
          { status: 200 }
        );
      } // if
    } // if

    // new tracker entry
    const created = await Opportunity.create({
      owner: userId,
      type: rec.type,
      title: rec.title,
      organization: rec.organization,
      location: rec.location,
      workMode: rec.workMode,
      pay: rec.pay,
      applicationLink: rec.applicationLink,
      skills: rec.skills,
      description: rec.description,
      status: "Applied",
      source: "recommended",
    });

    // remember it so the card shows "in your tracker"
    await User.updateOne(
      { _id: userId, "recommendations.id": recommendationId },
      { $set: { "recommendations.$.opportunityId": created._id } }
    );

    return NextResponse.json(
      { message: `"${created.title}" was added to your tracker as Applied.`, opportunityId: created._id.toString(), alreadyTracked: false },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/recommendations/apply failed:", error);
    return NextResponse.json({ message: "Could not add it to your tracker." }, { status: 500 });
  } // catch
} // POST
