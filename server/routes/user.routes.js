
import express from "express";

import {
  getAllUsers,
  updateUserRole,
} from "../controllers/users.controller.js";

import { protect } from "../middlewares/auth.middleware.js";

const router = express.Router();

// ADMIN AUTHORIZATION
const adminOnly = (req, res, next) => {
  if (!req.user || req.user.role !== "admin") {
    return res.status(403).json({
      success: false,
      message: "Access denied. Admin only.",
    });
  }

  next();
};

// GET ALL USERS
router.get("/", protect, adminOnly, getAllUsers);

// UPDATE USER ROLE
router.patch("/:id/role", protect, adminOnly, updateUserRole);

export default router;
