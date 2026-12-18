
import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: true,
      trim: true,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    passwordHash: {
      type: String,
      required: true,
      select: false,
    },

    role: {
      type: String,
      enum: ["admin", "user"],
      default: "user",
    },

    // Identifies whether a user is a delivery rider
    isRider: {
      type: Boolean,
      default: false,
    },

    // Rider availability
    isAvailable: {
      type: Boolean,
      default: false,
    },

    // Rider's current location
    currentLocation: {
      latitude: {
        type: Number,
        default: null,
      },
      longitude: {
        type: Number,
        default: null,
      },
    },

    isVerified: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

userSchema.index({ isRider: 1, isAvailable: 1 });

const User = mongoose.model("User", userSchema);

export default User;
