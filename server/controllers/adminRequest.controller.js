
import mongoose from "mongoose";

import User from "../models/user.model.js";
import Session from "../models/session.model.js";

// ==========================================
// 1. REQUEST ADMIN ACCESS
// ==========================================
export const requestAdminAccess = async (req, res) => {
  try {
    const userId = req.user._id;

    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    if (user.role === "admin") {
      return res.status(400).json({
        success: false,
        message: "You are already an admin.",
      });
    }

    if (user.isRider) {
      return res.status(400).json({
        success: false,
        message: "Riders cannot request admin access.",
      });
    }

    if (user.adminRequestStatus === "pending") {
      return res.status(409).json({
        success: false,
        message: "Your admin request is already pending.",
      });
    }

    const updatedUser = await User.findOneAndUpdate(
      {
        _id: userId,
        role: "user",
        isRider: false,
        adminRequestStatus: {
          $in: ["none", "rejected", null],
        },
      },
      {
        $set: {
          adminRequestStatus: "pending",
        },
      },
      {
        new: true,
        runValidators: true,
      }
    ).select("_id username email role adminRequestStatus");

    if (!updatedUser) {
      return res.status(409).json({
        success: false,
        message: "Unable to submit request. Please try again.",
      });
    }

    return res.status(201).json({
      success: true,
      message: "Admin access request submitted successfully.",
      user: updatedUser,
    });
  } catch (error) {
    console.error("Request Admin Access Error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error.",
    });
  }
};

// ==========================================
// 2. GET ALL PENDING ADMIN REQUESTS
// ==========================================
export const getAdminRequests = async (req, res) => {
  try {
    const requests = await User.find({
      role: "user",
      isRider: false,
      adminRequestStatus: "pending",
    })
      .select("_id username email createdAt adminRequestStatus")
      .sort({ createdAt: 1 });

    return res.status(200).json({
      success: true,
      count: requests.length,
      requests,
    });
  } catch (error) {
    console.error("Get Admin Requests Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch admin requests.",
    });
  }
};

// ==========================================
// 3. APPROVE OR REJECT ADMIN REQUEST
// ==========================================
export const reviewAdminRequest = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID.",
      });
    }

    if (!["approved", "rejected"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Status must be approved or rejected.",
      });
    }

    if (req.user._id.toString() === id) {
      return res.status(400).json({
        success: false,
        message: "You cannot review your own request.",
      });
    }

    const updateFields =
      status === "approved"
        ? {
            role: "admin",
            adminRequestStatus: "approved",
          }
        : {
            adminRequestStatus: "rejected",
          };

    const updatedUser = await User.findOneAndUpdate(
      {
        _id: id,
        role: "user",
        isRider: false,
        adminRequestStatus: "pending",
      },
      {
        $set: updateFields,
      },
      {
        new: true,
        runValidators: true,
      }
    ).select("_id username email role adminRequestStatus");

    if (!updatedUser) {
      return res.status(404).json({
        success: false,
        message: "Pending admin request not found.",
      });
    }

    // Revoke existing sessions after approval.
    if (status === "approved") {
      try {
        await Session.updateMany(
          {
            userId: updatedUser._id,
            revoked: false,
          },
          {
            $set: {
              revoked: true,
            },
          }
        );
      } catch (sessionError) {
        console.error(
          "Session Revocation Error:",
          sessionError.message
        );
      }
    }

    return res.status(200).json({
      success: true,
      message:
        status === "approved"
          ? "Admin access approved successfully."
          : "Admin access request rejected.",
      user: updatedUser,
    });
  } catch (error) {
    console.error("Review Admin Request Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to review admin request.",
    });
  }
};
