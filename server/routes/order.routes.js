
import express from "express";

import {
  createOrder,
  getAllOrders,
  getOrderById,
  updateOrder,
  cancelOrder,
  getRiderOrders,
  updateOrderStatus,
} from "../controllers/order.controller.js";

import { protect } from "../middlewares/auth.middleware.js";

const router = express.Router();

// Authentication middleware
router.use(protect);

// Admin authorization
const adminOnly = (req, res, next) => {
  if (!req.user || req.user.role !== "admin") {
    return res.status(403).json({
      success: false,
      message: "Admin access required",
    });
  }

  next();
};

// Rider authorization
const riderOnly = (req, res, next) => {
  if (!req.user || req.user.isRider !== true) {
    return res.status(403).json({
      success: false,
      message: "Rider access required",
    });
  }

  next();
};

// Admin routes
router.post("/", adminOnly, createOrder);

router.get("/", adminOnly, getAllOrders);

router.get("/:id", adminOnly, getOrderById);

router.put("/:id", adminOnly, updateOrder);

router.patch("/:id/cancel", adminOnly, cancelOrder);

// Rider routes
router.get("/rider/my-orders", riderOnly, getRiderOrders);

router.patch("/:id/status", riderOnly, updateOrderStatus);

export default router;
