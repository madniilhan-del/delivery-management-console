
import mongoose from "mongoose";
import appConfig from "./config.js";

const connectDB = async () => {
  try {
    const connection = await mongoose.connect(appConfig.MONGO_URI);

    console.log(
      `MongoDB connected successfully: ${connection.connection.host}`
    );

    return connection;

  } catch (error) {
    console.error("MongoDB connection failed:", error.message);
    throw error;
  }
};

export default connectDB;
