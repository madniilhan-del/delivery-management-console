
import express from "express";

import {
  register,
  logIn,
  refreshtoken,
  logOut,
  logOutAll,
  getUser,
  verifyEmail,
  forgotPassword,
  resetPassword,
} from "../controllers/auth.controller.js";

import { protect } from "../middlewares/auth.middleware.js";
import { validate } from "../middlewares/validate.middleware.js"
import { authLimiter } from "../middlewares/rateLimit.middleware.js";

import {
  registerSchema,
  loginSchema,
} from "../Validator/authValidation.js";

const router = express.Router();

// Register
router.post(
  "/register",
  authLimiter,
  validate(registerSchema),
  register
);

// Login
router.post(
  "/login",
  authLimiter,
  validate(loginSchema),
  logIn
);

// Refresh access token
router.post("/refresh", authLimiter, refreshtoken);

// Logout current device
router.post("/logout", logOut);

// Logout all devices
router.post("/logout-all", protect, logOutAll);

// Get logged-in user
router.get("/me", protect, getUser);

// Email verification
router.post("/verify-email", authLimiter, verifyEmail);

// Forgot password
router.post("/forgot-password", authLimiter, forgotPassword);

// Reset password
router.post("/reset-password/:token", authLimiter, resetPassword);

export default router;
