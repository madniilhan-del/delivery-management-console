
import User from "../models/user.model.js";

// ==========================================
// GET ALL REGISTERED USERS
// ==========================================

export const getAllUsers = async (req, res) => {
  try {
    const users = await User.find()
      .select(
        "username email role isRider isAvailable activeOrdersCount currentLocation lastLocationUpdatedAt isVerified createdAt"
      )
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: users.length,
      users,
    });
  } catch (error) {
    console.error("GET ALL USERS ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch registered users.",
    });
  }
};

// ==========================================
// UPDATE USER ROLE
// ==========================================

export const updateUserRole = async (req, res) => {
  try {
    const { id } = req.params;
    const { role, isRider } = req.body;

    if (!["user", "admin"].includes(role)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user role.",
      });
    }

    if (typeof isRider !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "isRider must be a boolean.",
      });
    }

    if (role === "admin" && isRider) {
      return res.status(400).json({
        success: false,
        message: "An admin cannot be assigned as a rider.",
      });
    }

    if (req.user._id.toString() === id) {
      return res.status(403).json({
        success: false,
        message: "You cannot change your own role.",
      });
    }

    const user = await User.findById(id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    if (user.role === "admin" && role !== "admin") {
      const adminCount = await User.countDocuments({
        role: "admin",
      });

      if (adminCount <= 1) {
        return res.status(400).json({
          success: false,
          message: "Cannot remove the last administrator.",
        });
      }
    }

    user.role = role;
    user.isRider = isRider;

    if (!isRider) {
      user.isAvailable = false;
      user.activeOrdersCount = 0;
      user.currentLocation = {
        latitude: null,
        longitude: null,
      };
      user.lastLocationUpdatedAt = null;
    }

    await user.save();

    return res.status(200).json({
      success: true,
      message: "User role updated successfully.",
      user: {
        _id: user._id,
        username: user.username,
        email: user.email,
        role: user.role,
        isRider: user.isRider,
        isAvailable: user.isAvailable,
        activeOrdersCount: user.activeOrdersCount,
        currentLocation: user.currentLocation,
        isVerified: user.isVerified,
      },
    });
  } catch (error) {
    console.error("UPDATE USER ROLE ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update user role.",
    });
  }
};
