import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import connectMongoDB from "@/config/mongodb";
import Opportunity from "@/models/opportunitySchema";
import { validateOpportunity } from "@/lib/validateOpportunity";
import { cancelJobReminder, sendDeadlineEmail } from "@/lib/email";
import User from "@/models/userSchema";



// handles the CRUD ops for opportunities
type RouteContext = { params: Promise<{ id: string }> };

// checks if the given string is valid
function isValidId(id: string): boolean {
  return /^[a-f\d]{24}$/i.test(id);
}

export async function POST(_request: NextRequest, { params }: RouteContext) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ message: "Please log in." }, { status: 401 });
  }

  const { id } = await params;
  if (!isValidId(id)) {
    return NextResponse.json({ message: "Invalid opportunity id." }, { status: 400 });
  }

  try {
    await connectMongoDB();
    const opportunity = await Opportunity.findById(id);
    if (!opportunity) {
      return NextResponse.json({ message: "Opportunity not found." }, { status: 404 });
    }
    if (opportunity.owner.toString() !== session.user.id) {
      return NextResponse.json({ message: "You can only email your own opportunities." }, { status: 403 });
    }
    if (!opportunity.deadline) {
      return NextResponse.json({ message: "Add a deadline first." }, { status: 400 });
    }

    const user = await User.findById(session.user.id).select("email");
    if (!user?.email) {
      return NextResponse.json({ message: "Your account has no email address." }, { status: 400 });
    }

    await sendDeadlineEmail({
      to: user.email,
      title: opportunity.title,
      organization: opportunity.organization,
      deadline: opportunity.deadline.toISOString(),
    });
    return NextResponse.json({ message: "Calendar invite emailed to you." }, { status: 200 });
  } catch (error) {
    console.error(`POST /api/opportunities/${id} calendar email failed:`, error);
    return NextResponse.json({ message: "Could not send calendar invite." }, { status: 500 });
  }
}

// checks the given string is a valid MongoDB ObjectId
export async function GET(_request: NextRequest, { params }: RouteContext) {
  
  // await the params promise to get the id from the URL
  const { id } = await params;
  if (!isValidId(id)) {
    return NextResponse.json({ message: "Invalid opportunity id." }, { status: 400 });
  } // if

  try {
    // findById() resolves to the document
    await connectMongoDB();
    const op = await Opportunity.findById(id).populate("owner", "username").lean();

    // null throws 404 nf 
    if (!op) {
      return NextResponse.json({ message: "Opportunity not found." }, { status: 404 });
    }

    // throws a 200
    return NextResponse.json({ opportunity: op }, { status: 200 });
  } catch (error) {
    console.error(`GET /api/opportunities/${id} failed:`, error);
    return NextResponse.json({ message: "Could not load the opportunity." }, { status: 500 });
  } // catch
} // GET

// put operation to update an opportunity
export async function PUT(request: NextRequest, { params }: RouteContext) {
  const { id } = await params;

  // must be logged in throws otherwise 401 unauth
  const sess = await auth();
  if (!sess?.user?.id) {
    return NextResponse.json({ message: "You must be logged in to edit." }, { status: 401 });
  } // if

  // the id in the URL must look like a MongoDB id or otherwise 400
  if (!isValidId(id)) {
    return NextResponse.json({ message: "Invalid opportunity id." }, { status: 400 });
  } // if 

  // read and validate the body 
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: "Request body must be JSON." }, { status: 400 });
  } // tyr

  const { data, errors } = validateOpportunity(body, "update");
  if (errors.length > 0) {
    return NextResponse.json({ message: errors[0], errors }, { status: 400 });
  } // if 

  try {
    await connectMongoDB();

    // does the opportunity exist? 
    const existing = await Opportunity.findById(id);
    if (!existing) {
      return NextResponse.json({ message: "Opportunity not found." }, { status: 404 });
    }

    // is the logged-in user the owner?
    if (existing.owner.toString() !== sess.user.id) {
      return NextResponse.json(
        { message: "You can only edit opportunities you added." },
        { status: 403 }
      );
    } // if

    // apply changes
    const updated = await Opportunity.findByIdAndUpdate(id, data, {
      new: true,
      runValidators: true,
    })
      .populate("owner", "username")
      .lean();

    if (updated && updated.status !== "Interested" && updated.reminderEmailId) {
      try {
        await cancelJobReminder(updated.reminderEmailId);
        await Opportunity.updateOne({ _id: id }, { $set: { reminderEmailId: null } });
      } catch (error) {
        console.error("Could not cancel opportunity reminder:", error);
      }
    }

    
    // accept 
    return NextResponse.json({ message: "Opportunity updated.", opportunity: updated }, { status: 200 });
  } catch (error) {
    console.error(`PUT /api/opportunities/${id} failed:`, error);
    return NextResponse.json({ message: "Could not update the opportunity." }, { status: 500 });
  } // catch
} // PUT

//* handler for del reqs */
export async function DELETE(_request: NextRequest, { params }: RouteContext) {
  const { id } = await params;

  // must be logged in 
  const sess = await auth();
  if (!sess?.user?.id) {
    return NextResponse.json({ message: "You must be logged in to delete." }, { status: 401 });
  } // if 

  // check for validity
  if (!isValidId(id)) {
    return NextResponse.json({ message: "Invalid opportunity id." }, { status: 400 });
  } // if

  try {
    await connectMongoDB();

    // exits?
    const exists = await Opportunity.findById(id);
    if (!exists) {
      return NextResponse.json({ message: "Opportunity not found." }, { status: 404 });
    } // if

    // checks if is owner
    if (exists.owner.toString() !== sess.user.id) {
      return NextResponse.json(
        { message: "You can only delete opportunities you added." },
        { status: 403 }
      );
    } // if

    // delete and resolve in mongodb
    await exists.deleteOne();
    if (exists.reminderEmailId) {
      try {
        await cancelJobReminder(exists.reminderEmailId);
      } catch (error) {
        console.error("Could not cancel deleted opportunity reminder:", error);
      }
    }

    // success
    return NextResponse.json({ message: "Opportunity deleted.", id }, { status: 200 });
  } catch (error) {
    console.error(`DELETE /api/opportunities/${id} failed:`, error);
    return NextResponse.json({ message: "Could not delete the opportunity." }, { status: 500 });
  } // catch
} // DELETE
