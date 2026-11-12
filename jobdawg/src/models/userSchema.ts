import mongoose, { Schema, Model } from "mongoose";

/** Stores the shape of a user document in MongoDB */

// describe the shape of a user dom
export interface IUser {
  username: string;
  email: string;
  password: string; // bcrypt hash, not plain text
  createdAt?: Date;
  updatedAt?: Date;
}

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
