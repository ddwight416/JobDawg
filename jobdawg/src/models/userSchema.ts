import mongoose, { Schema, Model } from "mongoose";
import { OPPORTUNITY_TYPES, WORK_MODES } from "@/lib/opportunityOptions";
import {
  AVAILABILITY,
  EXPERIENCE_LEVELS,
  INDUSTRIES,
  SCHOOL_YEARS,
  type PreferencesData,
  type RecommendationData,
} from "@/lib/preferenceOptions";

/** Stores the shape of a user document in MongoDB */

// describe the shape of a user dom
export interface IUser {
  username: string;
  email: string;
  password: string; // bcrypt hash, not plain text

  // email verification, false until they click the link
  // accounts made before verification existed don't have the field so they still work
  emailVerified?: boolean;
  verificationTokenHash?: string | null; // sha256 of the token, never the raw token
  verificationTokenExpires?: Date | null;
  verificationEmailSentAt?: Date | null; // so resend can't spam

  // onboarding questionnaire answers, null until they fill it out
  preferences?: (Omit<PreferencesData, "completedAt"> & { completedAt: Date }) | null;

  // the gemini curated jobs, cached so the homepage doesn't call gemini every load
  recommendations: Omit<RecommendationData, "tracked">[];
  recommendationsGeneratedAt?: Date | null;

  // "title|organization" of jobs they hit not interested on, so gemini doesn't suggest them again
  dismissedJobs: string[];
  
  // the last jobs they hid, so they can see & unhide them in preferences
  hiddenJobs: Omit<RecommendationData, "tracked">[];

  createdAt?: Date;
  updatedAt?: Date;
} // IUser

// the questionnaire answers
const preferencesSchema = new Schema(
  {
    experienceLevel: { type: String, enum: EXPERIENCE_LEVELS, required: true },
    schoolYear: { type: String, enum: SCHOOL_YEARS, required: true },
    major: { type: String, trim: true, default: "" },
    skills: { type: [String], default: [] },
    experienceSummary: { type: String, trim: true, default: "", maxlength: 1500 },
    roles: { type: String, trim: true, required: true, maxlength: 300 },
    opportunityTypes: { type: [{ type: String, enum: OPPORTUNITY_TYPES }], default: [] },
    workModes: { type: [{ type: String, enum: WORK_MODES }], default: [] },
    industries: { type: [{ type: String, enum: INDUSTRIES }], default: [] },
    locations: { type: String, trim: true, default: "" },
    availability: { type: String, enum: [...AVAILABILITY, ""], default: "" },
    payExpectation: { type: String, trim: true, default: "" },
    completedAt: { type: Date, required: true },
  },
  { _id: false }
); // preferencesSchema

// one curated job
const recommendationSchema = new Schema(
  {
    id: { type: String, required: true },
    title: { type: String, required: true },
    organization: { type: String, required: true },
    location: { type: String, default: "" },
    type: { type: String, enum: OPPORTUNITY_TYPES, required: true },
    workMode: { type: String, enum: [...WORK_MODES, ""], default: "" },
    pay: { type: String, default: "" },
    applicationLink: { type: String, required: true },
    description: { type: String, default: "" },
    skills: { type: [String], default: [] },
    matchReason: { type: String, default: "" },
    opportunityId: { type: Schema.Types.ObjectId, ref: "Opportunity", default: null },
  },
  { _id: false }
); // recommendationSchema

// build the Mongoose schema with rules regarding validation
const userSchema = new Schema<IUser>(
  {
    username: {
      type: String,
      required: [true, "Username is required"],
      trim: true,
      minlength: [2, "Username must be at least 2 characters"],
      maxlength: [40, "Username must be 40 characters or less"],
    },

    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true, // MongoDB builds a unique index, so no duplicate accounts
      lowercase: true, // "Hairy@UGA.edu" and "hairy@uga.edu" are the same user
      trim: true,
    },

    password: {
      type: String,
      required: [true, "Password is required"],
    },

    // no default on purpose, see the interface comment
    emailVerified: { type: Boolean },
    verificationTokenHash: { type: String, default: null, index: true },
    verificationTokenExpires: { type: Date, default: null },
    verificationEmailSentAt: { type: Date, default: null },

    preferences: { type: preferencesSchema, default: null },
    recommendations: { type: [recommendationSchema], default: [] },
    recommendationsGeneratedAt: { type: Date, default: null },
    dismissedJobs: { type: [String], default: [] },
    hiddenJobs: { type: [recommendationSchema], default: [] },
  },

  {
    // let Mongoose add [C]RUD for createdAt and CR[U]D for updatedAt
    timestamps: true,
  } // schema

); // schema

// reuse the comp model if it exists or create it
const User: Model<IUser> = (mongoose.models.User as Model<IUser>) || mongoose.model<IUser>("User", userSchema);

// export user model
export default User;
