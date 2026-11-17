import mongoose, { Schema, Model, Types } from "mongoose";
import {
  OPPORTUNITY_TYPES,
  WORK_MODES,
  STATUSES,
  SOURCES,
  type OpportunityKind,
  type WorkMode,
  type Status,
  type Source,
} from "@/lib/opportunityOptions";

/** Stores the shape of an opportunity document in MongoDB */

// TS interface for an opportunity dom
export interface IOpportunity {
  owner: Types.ObjectId;
  type: OpportunityKind;
  title: string;
  organization: string;
  location?: string;
  workMode?: WorkMode | "";
  pay?: string;
  deadline?: Date | null;
  reminderEmailId?: string | null;
  applicationLink?: string;
  skills: string[];
  description?: string;
  status: Status;
  image?: string;
  source: Source; 
  createdAt?: Date;
  updatedAt?: Date;
} // IOpportunity

// validation rules for the schema
const opportunitySchema = new Schema<IOpportunity>(
  {
    owner: {
      type: Schema.Types.ObjectId,
      ref: "User", // lets us .populate("owner") to get the username
      required: true,
      index: true, // we look up "my opportunities" by owner a lot
    },
    type: {
      type: String,
      enum: OPPORTUNITY_TYPES,
      required: [true, "Type is required"],
    },
    title: {
      type: String,
      required: [true, "Title is required"],
      trim: true,
      maxlength: 120,
    },
    organization: {
      type: String,
      required: [true, "Organization is required"],
      trim: true,
      maxlength: 120,
    },
    location: { type: String, trim: true, default: "" },
    workMode: { type: String, enum: [...WORK_MODES, ""], default: "" },
    pay: { type: String, trim: true, default: "" },
    deadline: { type: Date, default: null },
    reminderEmailId: { type: String, default: null },
    applicationLink: { type: String, trim: true, default: "" },
    skills: { type: [String], default: [] },
    description: { type: String, trim: true, default: "", maxlength: 4000 },
    status: { type: String, enum: STATUSES, default: "Interested" },
    image: { type: String, default: "" },
    source: { type: String, enum: SOURCES, default: "manual" },
  }, // schema
  {
    // CRUD auto createdAt / updatedAt fields
    timestamps: true,
  } 
);

// re-use the compiled model if it exists, otherwise create it
const Opportunity: Model<IOpportunity> =
  (mongoose.models.Opportunity as Model<IOpportunity>) ||
  mongoose.model<IOpportunity>("Opportunity", opportunitySchema);

// export the model so we can use it in API
export default Opportunity;
