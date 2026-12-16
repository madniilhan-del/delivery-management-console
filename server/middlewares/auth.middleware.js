
import jwt from "jsonwebtoken";

import appConfig from "../config/config.js";
import User from "../models/userModel.js";

export const protect = async (req, res, next) => {
  try {
    let token;

    // Read access token from Authorization header
    if (
      req.headers.authorization &&
      req.headers.authorization.startsWith("Bearer ")
    ) {
      token = req.headers.authorization.split(" ")[1];
    }

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Access denied. Please login first.",
      });
    }

    // Verify JWT token
    const decoded = jwt.verify(token, appConfig.JWT_SECRET);

    // Find user from database
    const user = await User.findById(decoded.userId);

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "User not found. Please login again.",
      });
    }

    // Check account status
    if (!user.isVerified) {
      return res.status(403).json({
        success: false,
        message: "Please verify your account first.",
      });
    }

    req.user = user;

    next();
  } catch (error) {
    if (error.name === "TokenExpiredError") {
      return res.status(401).json({
        success: false,
        message: "Access token expired.",
      });
    }

    return res.status(401).json({
      success: false,
      message: "Invalid access token.",
    });
  }
};
