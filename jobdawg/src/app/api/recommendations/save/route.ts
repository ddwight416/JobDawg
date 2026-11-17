import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import connectMongoDB from "@/config/mongodb";
import User from "@/models/userSchema";
import Opportunity from "@/models/opportunitySchema";
import { sendJobSummaryEmail, summarizeJobPosting, scheduleJobReminder } from "@/lib/email";

/** Saves a recommended job as Interested and emails its summary. */
export async function POST(request: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ message: "Please log in to save this job." }, { status: 401 });
  }

  let recommendationId: string;
  try {
    const body = (await request.json()) as { recommendationId?: unknown };
    recommendationId = typeof body.recommendationId === "string" ? body.recommendationId : "";
  } catch {
    return NextResponse.json({ message: "Request body must be JSON." }, { status: 400 });
  }
  if (!recommendationId) {
    return NextResponse.json({ message: "Missing recommendationId." }, { status: 400 });
  }

  try {
    await connectMongoDB();
    const user = await User.findById(session.user.id).select("email recommendations").lean();
    const rec = user?.recommendations.find((item) => item.id === recommendationId);
    if (!rec || !user) {
      return NextResponse.json({ message: "That match is out of date. Refresh your matches." }, { status: 404 });
    }

    if (rec.opportunityId) {
      const existing = await Opportunity.findOne({ _id: rec.opportunityId, owner: session.user.id });
      if (existing) {
        return NextResponse.json({ message: "This job is already in your tracker.", opportunityId: existing._id.toString(), alreadySaved: true });
      }
    }

    const savedAt = new Date();
    const deadline = new Date(savedAt.getTime() + 3 * 24 * 60 * 60 * 1000);
    const created = await Opportunity.create({
      owner: session.user.id,
      type: rec.type,
      title: rec.title,
      organization: rec.organization,
      location: rec.location,
      workMode: rec.workMode,
      pay: rec.pay,
      applicationLink: rec.applicationLink,
      skills: rec.skills,
      description: rec.description,
      deadline,
      status: "Interested",
      source: "recommended",
    });
    await User.updateOne(
      { _id: session.user.id, "recommendations.id": recommendationId },
      { $set: { "recommendations.$.opportunityId": created._id } }
    );

    // The saved job succeeds even if the email provider is temporarily unavailable.
    let emailSent = false;
    let reminderSet = false;
    try {
      const reminderEmailId = await scheduleJobReminder({
        to: user.email, title: rec.title, organization: rec.organization,
        applicationLink: rec.applicationLink, deadline, savedAt,
      });
      await Opportunity.updateOne({ _id: created._id }, { $set: { reminderEmailId } });
      reminderSet = true;
    } catch (error) {
      console.error("Scheduling job reminder failed:", error);
    }
    try {
      const summary = await summarizeJobPosting({
        title: rec.title,
        organization: rec.organization,
        description: rec.description,
        skills: rec.skills,
      });
      await sendJobSummaryEmail({
        to: user.email,
        title: rec.title,
        organization: rec.organization,
        summary,
        applicationLink: rec.applicationLink,
        deadline,
        reminderSet,
      });
      emailSent = true;
    } catch (error) {
      console.error("Saved job summary email failed:", error);
    }

    return NextResponse.json({
      message: emailSent
        ? `Job saved. A summary was emailed to you.${reminderSet ? " A reminder is set for two days from now." : " The two-day reminder could not be set."}`
        : `Job saved. The summary email could not be sent.${reminderSet ? " A reminder is set for two days from now." : " The two-day reminder could not be set."}`,
      opportunityId: created._id.toString(),
      emailSent,
    }, { status: 201 });
  } catch (error) {
    console.error("POST /api/recommendations/save failed:", error);
    return NextResponse.json({ message: "Could not save this job." }, { status: 500 });
  }
}
