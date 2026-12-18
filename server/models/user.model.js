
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

    // User role
    role: {
      type: String,
      enum: ["admin", "user"],
      default: "user",
    },

    // Admin access request status
    adminRequestStatus: {
      type: String,
      enum: ["none", "pending", "approved", "rejected"],
      default: "none",
    },

    // Rider identification
    isRider: {
      type: Boolean,
      default: false,
    },

    // Rider availability
    isAvailable: {
      type: Boolean,
      default: false,
    },

    // Maximum 2 active orders
    activeOrdersCount: {
      type: Number,
      default: 0,
      min: 0,
      max: 2,
    },

    // Rider current location
    currentLocation: {
      latitude: {
        type: Number,
        default: null,
        min: -90,
        max: 90,
      },

      longitude: {
        type: Number,
        default: null,
        min: -180,
        max: 180,
      },
    },

    lastLocationUpdatedAt: {
      type: Date,
      default: null,
    },

    isVerified: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

// Indexes
userSchema.index({
  isRider: 1,
  isAvailable: 1,
  activeOrdersCount: 1,
});

userSchema.index({
  role: 1,
  adminRequestStatus: 1,
});

const User = mongoose.model("User", userSchema);

export default User;
