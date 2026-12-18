
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import crypto from "crypto";

import User from "../models/user.model.js";
import Session from "../models/session.model.js";
import EmailVerification from "../models/emailverify.model.js";
import PasswordReset from "../models/resetPass.model.js";

import appConfig from "../config/config.js";
import {
  sendEmail,
  sendOTP,
} from "../Services/email.service.js";

// ======================================
// TOKEN CONFIGURATION
// ======================================

const ACCESS_TOKEN_EXPIRY = "15m";
const REFRESH_TOKEN_EXPIRY = 7 * 24 * 60 * 60 * 1000;
const OTP_EXPIRY = 10 * 60 * 1000;
const RESET_TOKEN_EXPIRY = 15 * 60 * 1000;

// ======================================
// COOKIE CONFIGURATION
// ======================================

const cookieOptions = {
  httpOnly: true,
  secure: appConfig.NODE_ENV === "production",
  sameSite: "lax",
  path: "/api/auth",
};

// ======================================
// HELPER FUNCTIONS
// ======================================

// Generate 6-digit OTP
const generateOtp = () => {
  return crypto.randomInt(100000, 1000000).toString();
};

// Hash OTP or tokens
const hashValue = (value) => {
  return crypto
    .createHash("sha256")
    .update(value)
    .digest("hex");
};

// Generate access JWT
const generateAccessToken = (userId, sessionId) => {
  return jwt.sign(
    {
      userId,
      sessionId,
    },
    appConfig.JWT_SECRET,
    {
      expiresIn: ACCESS_TOKEN_EXPIRY,
    }
  );
};

// Generate secure refresh token
const generateRefreshToken = () => {
  return crypto.randomBytes(64).toString("hex");
};

// Set refresh token cookie
const setRefreshCookie = (res, token) => {
  res.cookie("refreshToken", token, {
    ...cookieOptions,
    maxAge: REFRESH_TOKEN_EXPIRY,
  });
};

// Clear refresh token cookie
const clearRefreshCookie = (res) => {
  res.clearCookie("refreshToken", cookieOptions);
};

// Create login session
const createSession = async (user, req, res) => {
  try {
    // 1. Generate refresh token
    const refreshToken = generateRefreshToken();

    // 2. Create session in MongoDB
    const session = await Session.create({
      userId: user._id,
      refreshTokenHash: hashValue(refreshToken),
      ipAddress: req.ip,
      userAgent: req.headers["user-agent"],
      expiresAt: new Date(
        Date.now() + REFRESH_TOKEN_EXPIRY
      ),
    });

    // 3. Generate access token
    const accessToken = generateAccessToken(
      user._id,
      session._id
    );

    // 4. Set refresh token cookie
    setRefreshCookie(res, refreshToken);

    return accessToken;

  } catch (error) {
    console.error("CREATE SESSION ERROR:", error);
    throw error;
  }
};

// Safe public user response
const getPublicUser = (user) => ({
  id: user._id,
  username: user.username,
  email: user.email,
  role: user.role,
  isRider: user.isRider,
  isAvailable: user.isAvailable,
  isVerified: user.isVerified,
});

// ======================================
// 1. REGISTER
// ======================================

export const register = async (req, res) => {
  try {
    const { username, email, password } = req.body;

    // Validate required fields
    if (!username || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "Username, email and password are required.",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    // Validate password
    if (password.length < 8 || password.length > 72) {
      return res.status(400).json({
        success: false,
        message: "Password must be between 8 and 72 characters.",
      });
    }

    // Check existing username or email
    const userExists = await User.findOne({
      $or: [
        { username: username.trim() },
        { email: normalizedEmail },
      ],
    });

    if (userExists) {
      return res.status(409).json({
        success: false,
        message: "Username or email already registered.",
      });
    }

    // Hash password
    const passwordHash = await bcrypt.hash(password, 12);

    // Create user
    const user = await User.create({
      username: username.trim(),
      email: normalizedEmail,
      passwordHash,
      role: "user",
      isRider: false,
      isAvailable: false,
      isVerified: false,
    });

    // Generate OTP
    const otp = generateOtp();
    const otpHash = hashValue(otp);

    // Save OTP
    await EmailVerification.create({
      userId: user._id,
      otpHash,
      expiresAt: new Date(Date.now() + OTP_EXPIRY),
    });

    // Send verification OTP
    await sendOTP(
      user.email,
      otp,
      "account_verification"
    );

    return res.status(201).json({
      success: true,
      message: "User registered successfully. Please verify your email.",
      user: getPublicUser(user),
    });

  } catch (error) {
    console.error("REGISTER ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Registration failed.",
    });
  }
};

// ======================================
// 2. LOGIN
// ======================================

export const logIn = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Validate required fields
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required.",
      });
    }

    // Find user and include password hash
    const user = await User.findOne({
      email: email.trim().toLowerCase(),
    }).select("+passwordHash");

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    // Check email verification
    if (!user.isVerified) {
      return res.status(403).json({
        success: false,
        message: "Email is not verified. Please verify your account.",
      });
    }

    // Compare password
    const isPasswordValid = await bcrypt.compare(
      password,
      user.passwordHash
    );

    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    // Create session and generate tokens
    const accessToken = await createSession(
      user,
      req,
      res
    );

    return res.status(200).json({
      success: true,
      message: "User logged in successfully.",
      user: getPublicUser(user),
      accessToken,
    });

  } catch (error) {
    console.error("LOGIN ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Login failed. Please try again.",
    });
  }
};

// ======================================
// 3. REFRESH ACCESS TOKEN
// ======================================

export const refreshtoken = async (req, res) => {
  try {
    const refreshToken = req.cookies?.refreshToken;

    if (!refreshToken) {
      return res.status(401).json({
        success: false,
        message: "Refresh token not found.",
      });
    }

    const refreshTokenHash = hashValue(refreshToken);

    // Find valid session
    const session = await Session.findOne({
      refreshTokenHash,
      revoked: false,
      expiresAt: { $gt: new Date() },
    });

    if (!session) {
      clearRefreshCookie(res);

      return res.status(401).json({
        success: false,
        message: "Invalid or expired refresh token.",
      });
    }

    // Find user
    const user = await User.findById(session.userId);

    if (!user || !user.isVerified) {
      session.revoked = true;
      await session.save();

      clearRefreshCookie(res);

      return res.status(401).json({
        success: false,
        message: "User account is unavailable.",
      });
    }

    // Generate new refresh token
    const newRefreshToken = generateRefreshToken();

    // Rotate refresh token
    session.refreshTokenHash = hashValue(newRefreshToken);
    session.expiresAt = new Date(
      Date.now() + REFRESH_TOKEN_EXPIRY
    );

    await session.save();

    // Generate new access token
    const accessToken = generateAccessToken(
      user._id,
      session._id
    );

    // Update refresh cookie
    setRefreshCookie(res, newRefreshToken);

    return res.status(200).json({
      success: true,
      message: "Access token refreshed successfully.",
      accessToken,
    });

  } catch (error) {
    console.error("REFRESH TOKEN ERROR:", error);

    clearRefreshCookie(res);

    return res.status(401).json({
      success: false,
      message: "Unable to refresh token.",
    });
  }
};

// ======================================
// 4. LOGOUT CURRENT DEVICE
// ======================================

export const logOut = async (req, res) => {
  try {
    const refreshToken = req.cookies?.refreshToken;

    if (!refreshToken) {
      clearRefreshCookie(res);

      return res.status(200).json({
        success: true,
        message: "Already logged out.",
      });
    }

    const refreshTokenHash = hashValue(refreshToken);

    // Revoke current session
    await Session.findOneAndUpdate(
      {
        refreshTokenHash,
        revoked: false,
      },
      {
        $set: {
          revoked: true,
        },
      }
    );

    clearRefreshCookie(res);

    return res.status(200).json({
      success: true,
      message: "Logged out successfully.",
    });

  } catch (error) {
    console.error("LOGOUT ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Logout failed.",
    });
  }
};

// ======================================
// 5. LOGOUT ALL DEVICES
// ======================================

export const logOutAll = async (req, res) => {
  try {
    // Protect middleware provides req.user
    await Session.updateMany(
      {
        userId: req.user._id,
        revoked: false,
      },
      {
        $set: {
          revoked: true,
        },
      }
    );

    clearRefreshCookie(res);

    return res.status(200).json({
      success: true,
      message: "Logged out from all devices successfully.",
    });

  } catch (error) {
    console.error("LOGOUT ALL ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to logout from all devices.",
    });
  }
};

// ======================================
// 6. GET CURRENT USER
// ======================================

export const getUser = async (req, res) => {
  try {
    const user = req.user;

    return res.status(200).json({
      success: true,
      message: "User fetched successfully.",
      user: getPublicUser(user),
    });

  } catch (error) {
    console.error("GET USER ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch user.",
    });
  }
};

// ======================================
// 7. VERIFY EMAIL
// ======================================

export const verifyEmail = async (req, res) => {
  try {
    const { email, otp } = req.body;

    if (!email || !otp) {
      return res.status(400).json({
        success: false,
        message: "Email and OTP are required.",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const user = await User.findOne({
      email: normalizedEmail,
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    if (user.isVerified) {
      return res.status(200).json({
        success: true,
        message: "Email is already verified.",
      });
    }

    const otpHash = hashValue(otp);

    // Find valid OTP
    const otpDocument = await EmailVerification.findOne({
      userId: user._id,
      otpHash,
      expiresAt: { $gt: new Date() },
    });

    if (!otpDocument) {
      return res.status(400).json({
        success: false,
        message: "Invalid or expired OTP.",
      });
    }

    // Verify user email
    user.isVerified = true;
    await user.save();

    // Delete used OTP records
    await EmailVerification.deleteMany({
      userId: user._id,
    });

    return res.status(200).json({
      success: true,
      message: "Email verified successfully.",
      user: getPublicUser(user),
    });

  } catch (error) {
    console.error("VERIFY EMAIL ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Email verification failed.",
    });
  }
};

// ======================================
// 8. FORGOT PASSWORD
// ======================================

export const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({
        success: false,
        message: "Email is required.",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const genericMessage =
      "If the email exists, a password reset link has been sent.";

    const user = await User.findOne({
      email: normalizedEmail,
    });

    // Avoid revealing registered emails
    if (!user) {
      return res.status(200).json({
        success: true,
        message: genericMessage,
      });
    }

    // Delete previous reset requests
    await PasswordReset.deleteMany({
      userId: user._id,
    });

    // Generate secure reset token
    const rawToken = crypto.randomBytes(32).toString("hex");

    const tokenHash = hashValue(rawToken);

    // Save hashed reset token
    await PasswordReset.create({
      userId: user._id,
      tokenHash,
      expiresAt: new Date(
        Date.now() + RESET_TOKEN_EXPIRY
      ),
    });

    const resetURL =
      `${appConfig.CLIENT_URL}/reset-password/${rawToken}`;

    // Send reset email
    await sendEmail(
      user.email,
      "Password Reset Request",
      `<p>You requested a password reset.</p>
       <p>This link expires in 15 minutes.</p>
       <a href="${resetURL}">Reset Password</a>`
    );

    return res.status(200).json({
      success: true,
      message: genericMessage,
    });

  } catch (error) {
    console.error("FORGOT PASSWORD ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to process password reset request.",
    });
  }
};

// ======================================
// 9. RESET PASSWORD
// ======================================

export const resetPassword = async (req, res) => {
  try {
    const { token } = req.params;
    const { newPassword } = req.body;

    if (!token || !newPassword) {
      return res.status(400).json({
        success: false,
        message: "Token and new password are required.",
      });
    }

    // Validate password
    if (
      newPassword.length < 8 ||
      newPassword.length > 72
    ) {
      return res.status(400).json({
        success: false,
        message: "Password must be between 8 and 72 characters.",
      });
    }

    const tokenHash = hashValue(token);

    // Find valid reset request
    const resetRequest = await PasswordReset.findOne({
      tokenHash,
      usedAt: null,
      expiresAt: { $gt: new Date() },
    });

    if (!resetRequest) {
      return res.status(400).json({
        success: false,
        message: "Invalid or expired reset link.",
      });
    }

    const user = await User.findById(resetRequest.userId);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    // Hash new password
    user.passwordHash = await bcrypt.hash(
      newPassword,
      12
    );

    await user.save();

    // Mark reset token as used
    resetRequest.usedAt = new Date();
    await resetRequest.save();

    // Revoke all existing sessions
    await Session.updateMany(
      {
        userId: user._id,
        revoked: false,
      },
      {
        $set: {
          revoked: true,
        },
      }
    );

    return res.status(200).json({
      success: true,
      message: "Password reset successful. Please login again.",
    });

  } catch (error) {
    console.error("RESET PASSWORD ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Password reset failed.",
    });
  }
};
