
import express from "express";

import {
  requestAdminAccess,
  getAdminRequests,
  reviewAdminRequest,
} from "../controllers/adminRequest.controller.js";

import {
  protect,
  authorizeAdmin,
} from "../middlewares/auth.middleware.js";

const router = express.Router();

// All routes require authentication
router.use(protect);

// Normal user requests admin access
router.post("/request", requestAdminAccess);

// Only admin can view pending requests
router.get("/", authorizeAdmin, getAdminRequests);

// Only admin can approve or reject requests
router.patch(
  "/:id/review",
  authorizeAdmin,
  reviewAdminRequest
);

export default router;
