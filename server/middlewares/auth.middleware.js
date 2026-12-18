
import jwt from "jsonwebtoken";

import appConfig from "../config/config.js";
import User from "../models/user.model.js";
import Session from "../models/session.model.js";

// ======================================
// 1. AUTHENTICATION MIDDLEWARE
// ======================================

export const protect = async (req, res, next) => {
  try {
    let token;

    // Read access token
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

    // Verify JWT
    const decoded = jwt.verify(
      token,
      appConfig.JWT_SECRET
    );

    // Validate token payload
    if (!decoded.userId || !decoded.sessionId) {
      return res.status(401).json({
        success: false,
        message: "Invalid authentication token.",
      });
    }

    // Find user
    const user = await User.findById(
      decoded.userId
    ).select("-passwordHash");

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "User not found. Please login again.",
      });
    }

    // Verify account
    if (!user.isVerified) {
      return res.status(403).json({
        success: false,
        message: "Please verify your account first.",
      });
    }

    // Check active session
    const session = await Session.findOne({
      _id: decoded.sessionId,
      userId: user._id,
      revoked: false,
      expiresAt: { $gt: new Date() },
    });

    if (!session) {
      return res.status(401).json({
        success: false,
        message: "Session expired or revoked. Please login again.",
      });
    }

    // Attach authenticated user
    req.user = user;
    req.sessionId = session._id;

    return next();

  } catch (error) {
    if (error.name === "TokenExpiredError") {
      return res.status(401).json({
        success: false,
        message: "Access token expired. Please refresh your token.",
      });
    }

    if (
      error.name === "JsonWebTokenError" ||
      error.name === "NotBeforeError"
    ) {
      return res.status(401).json({
        success: false,
        message: "Invalid access token.",
      });
    }

    console.error("AUTH MIDDLEWARE ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error during authentication.",
    });
  }
};

// ======================================
// 2. ADMIN AUTHORIZATION
// ======================================

export const authorizeAdmin = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: "Authentication required.",
    });
  }

  if (req.user.role !== "admin") {
    return res.status(403).json({
      success: false,
      message: "Admin access required.",
    });
  }

  return next();
};

// ======================================
// 3. RIDER AUTHORIZATION
// ======================================

export const authorizeRider = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: "Authentication required.",
    });
  }

  if (
    req.user.role !== "user" ||
    req.user.isRider !== true
  ) {
    return res.status(403).json({
      success: false,
      message: "Rider access required.",
    });
  }

  return next();
};
