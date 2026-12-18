
import express from "express";

import {
  createOrder,
  getAllOrders,
  getMyOrders,
  getOrderById,
  updateOrder,
  cancelOrder,
  getRiderOrders,
  acceptOrder,
  updateOrderStatus,
} from "../controllers/order.controller.js";

import {
  protect,
  authorizeAdmin,
  authorizeRider,
} from "../middlewares/auth.middleware.js";

const router = express.Router();

router.use(protect);

// ==========================================
// CUSTOMER + ADMIN
// ==========================================

router.post("/", createOrder);

// ==========================================
// ADMIN ROUTES
// ==========================================

router.get("/", authorizeAdmin, getAllOrders);

router.patch("/:id/accept", authorizeAdmin, acceptOrder);

router.put("/:id", authorizeAdmin, updateOrder);

router.patch("/:id/cancel", authorizeAdmin, cancelOrder);

// ==========================================
// CUSTOMER ROUTES
// ==========================================

router.get("/my-orders", getMyOrders);

// ==========================================
// RIDER ROUTES
// ==========================================

router.get("/rider/my-orders", authorizeRider, getRiderOrders);

router.patch("/:id/status", authorizeRider, updateOrderStatus);

// ==========================================
// SHARED ORDER DETAILS
// ==========================================

router.get("/:id", getOrderById);

export default router;
