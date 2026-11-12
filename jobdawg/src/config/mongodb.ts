import mongoose from "mongoose";

/** Connects to MongoDB Atlas */

const connectMongoDB = async (): Promise<void> => {
  
  // read the connection string from env
  const uri = process.env.MONGODB_URI;

  // fail if env is missing
  if (!uri) {
    throw new Error("MONGODB_URI is not defined in env variables.");
  } // if

  
  // if mongoose connected alr, nothing further
  if (mongoose.connection.readyState === 1) {
    return;
  } // if

  try {
    // open the connection and await promise
    await mongoose.connect(uri);
    console.log("Connected to MongoDB Atlas successfully.");
  } catch (error) {

    // log err
    console.error("Error connecting to Atlas MongoDB:", error);
    throw error;
  } // try
};

// export the function 
export default connectMongoDB;
