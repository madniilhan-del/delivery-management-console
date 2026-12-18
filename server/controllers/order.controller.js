
import mongoose from "mongoose";

import Order from "../models/order.model.js";
import User from "../models/user.model.js";

import {
  assignNearestRider,
  releaseRiderOrderSlot,
} from "../Services/riderAssignment.service.js";

import {
  emitToAdmin,
  emitToRider,
  emitToOrderCustomer,
} from "../Services/socket.service.js";

// ==========================================
// SOCKET EVENT HELPERS
// ==========================================

const safeEmitToAdmin = (event, data) => {
  try {
    emitToAdmin(event, data);
  } catch (error) {
    console.error(`Socket admin event error (${event}):`, error.message);
  }
};

const safeEmitToRider = (riderId, event, data) => {
  try {
    if (riderId) {
      emitToRider(riderId.toString(), event, data);
    }
  } catch (error) {
    console.error(`Socket rider event error (${event}):`, error.message);
  }
};

const safeEmitToCustomer = (orderId, event, data) => {
  try {
    if (orderId) {
      emitToOrderCustomer(orderId.toString(), event, data);
    }
  } catch (error) {
    console.error(`Socket customer event error (${event}):`, error.message);
  }
};

// ==========================================
// VALIDATION HELPERS
// ==========================================

const validLocation = (location) => {
  return (
    location &&
    Number.isFinite(location.latitude) &&
    Number.isFinite(location.longitude) &&
    location.latitude >= -90 &&
    location.latitude <= 90 &&
    location.longitude >= -180 &&
    location.longitude <= 180
  );
};

const isAdmin = (user) => user?.role === "admin";

const isCustomer = (user) =>
  user?.role === "user" && user?.isRider !== true;

// ==========================================
// 1. CREATE ORDER (Admin + Customer)
// ==========================================

export const createOrder = async (req, res) => {
  try {
    if (!isAdmin(req.user) && !isCustomer(req.user)) {
      return res.status(403).json({
        success: false,
        message: "Only admins and customers can create orders.",
      });
    }

    const {
      customerId,
      deliveryAddress,
      storeLocation,
      deliveryLocation,
      totalAmount,
    } = req.body;

    if (
      typeof deliveryAddress !== "string" ||
      !deliveryAddress.trim() ||
      !validLocation(storeLocation) ||
      !validLocation(deliveryLocation) ||
      typeof totalAmount !== "number" ||
      !Number.isFinite(totalAmount) ||
      totalAmount < 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide valid order details.",
      });
    }

    let finalCustomer;

    if (isAdmin(req.user)) {
      if (!mongoose.isValidObjectId(customerId)) {
        return res.status(400).json({
          success: false,
          message: "Please provide a valid customer ID.",
        });
      }

      finalCustomer = await User.findOne({
        _id: customerId,
        role: "user",
        isRider: { $ne: true },
      }).select("_id username");

      if (!finalCustomer) {
        return res.status(404).json({
          success: false,
          message: "Customer not found.",
        });
      }
    } else {
      finalCustomer = {
        _id: req.user._id,
        username: req.user.username,
      };
    }

    const order = await Order.create({
      customerId: finalCustomer._id,
      customerName: finalCustomer.username,
      deliveryAddress: deliveryAddress.trim(),
      storeLocation,
      deliveryLocation,
      totalAmount,
      createdBy: req.user._id,
    });

    safeEmitToAdmin("order_created", order);

    return res.status(201).json({
      success: true,
      message: "Order placed successfully.",
      order,
    });
  } catch (error) {
    console.error("CREATE ORDER ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create order.",
    });
  }
};

// ==========================================
// 2. GET ALL ORDERS (Admin)
// ==========================================

export const getAllOrders = async (req, res) => {
  try {
    const orders = await Order.find()
      .populate("customerId", "username email")
      .populate("assignedRider", "username email currentLocation")
      .populate("createdBy", "username email")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: orders.length,
      orders,
    });
  } catch (error) {
    console.error("GET ALL ORDERS ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch orders.",
    });
  }
};

// ==========================================
// 3. GET CUSTOMER'S OWN ORDERS
// ==========================================

export const getMyOrders = async (req, res) => {
  try {
    if (!isCustomer(req.user)) {
      return res.status(403).json({
        success: false,
        message: "Only customers can access their orders.",
      });
    }

    const orders = await Order.find({
      customerId: req.user._id,
    })
      .populate("assignedRider", "username currentLocation")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: orders.length,
      orders,
    });
  } catch (error) {
    console.error("GET MY ORDERS ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch your orders.",
    });
  }
};

// ==========================================
// 4. GET SINGLE ORDER
// Admin / Customer Owner / Assigned Rider
// ==========================================

export const getOrderById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order ID.",
      });
    }

    const order = await Order.findById(id)
      .populate("customerId", "username email")
      .populate("assignedRider", "username email currentLocation")
      .populate("createdBy", "username email");

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found.",
      });
    }

    const requesterId = req.user._id.toString();

    const isOrderOwner =
      order.customerId?._id?.toString() === requesterId;

    const isAssignedRider =
      order.assignedRider?._id?.toString() === requesterId;

    if (
      !isAdmin(req.user) &&
      !isOrderOwner &&
      !isAssignedRider
    ) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to access this order.",
      });
    }

    return res.status(200).json({
      success: true,
      order,
    });
  } catch (error) {
    console.error("GET ORDER ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch order.",
    });
  }
};

// ==========================================
// 5. UPDATE ORDER (Admin)
// ==========================================

export const updateOrder = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order ID.",
      });
    }

    const allowedFields = [
      "customerName",
      "deliveryAddress",
      "storeLocation",
      "deliveryLocation",
      "totalAmount",
    ];

    const updates = {};

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: "No valid fields provided.",
      });
    }

    if (
      updates.customerName !== undefined &&
      (typeof updates.customerName !== "string" ||
        !updates.customerName.trim())
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid customer name.",
      });
    }

    if (
      updates.deliveryAddress !== undefined &&
      (typeof updates.deliveryAddress !== "string" ||
        !updates.deliveryAddress.trim())
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid delivery address.",
      });
    }

    if (
      updates.totalAmount !== undefined &&
      (typeof updates.totalAmount !== "number" ||
        !Number.isFinite(updates.totalAmount) ||
        updates.totalAmount < 0)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid total amount.",
      });
    }

    if (
      updates.storeLocation !== undefined &&
      !validLocation(updates.storeLocation)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid store location.",
      });
    }

    if (
      updates.deliveryLocation !== undefined &&
      !validLocation(updates.deliveryLocation)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid delivery location.",
      });
    }

    if (updates.customerName !== undefined) {
      updates.customerName = updates.customerName.trim();
    }

    if (updates.deliveryAddress !== undefined) {
      updates.deliveryAddress = updates.deliveryAddress.trim();
    }

    const order = await Order.findOneAndUpdate(
      {
        _id: id,
        orderStatus: "placed",
      },
      {
        $set: updates,
      },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!order) {
      return res.status(400).json({
        success: false,
        message: "Order not found or cannot be edited.",
      });
    }

    safeEmitToAdmin("order_updated", order);

    return res.status(200).json({
      success: true,
      message: "Order updated successfully.",
      order,
    });
  } catch (error) {
    console.error("UPDATE ORDER ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update order.",
    });
  }
};

// ==========================================
// 6. ACCEPT ORDER + AUTO RIDER ASSIGNMENT
// ==========================================

export const acceptOrder = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order ID.",
      });
    }

    const currentTime = new Date();

    const order = await Order.findOneAndUpdate(
      {
        _id: id,
        orderStatus: "placed",
        expiresAt: {
          $gt: currentTime,
        },
      },
      {
        $set: {
          orderStatus: "accepted",
          acceptedAt: currentTime,
          expiresAt: null,
        },
      },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!order) {
      return res.status(400).json({
        success: false,
        message: "Order not found, expired or already processed.",
      });
    }

    safeEmitToAdmin("order_updated", order);

    let assignment;

    try {
      assignment = await assignNearestRider(order._id);
    } catch (assignmentError) {
      console.error(
        "RIDER ASSIGNMENT ERROR:",
        assignmentError.message
      );

      return res.status(200).json({
        success: true,
        message: "Order accepted. Rider assignment is pending.",
        order,
        assignment: {
          success: false,
          message: "Assignment failed. Retry is required.",
        },
      });
    }

    if (!assignment.success) {
      return res.status(200).json({
        success: true,
        message:
          "Order accepted. No eligible rider is currently available.",
        order,
        assignment,
      });
    }

    const assignedOrder = assignment.order;
    const rider = assignment.rider;

    const riderId = rider?.id || assignedOrder.assignedRider;

    safeEmitToRider(riderId, "order_assigned", {
      order: assignedOrder,
      rider,
      distanceKm: assignment.distanceKm,
    });

    safeEmitToAdmin("order_assigned", {
      order: assignedOrder,
      rider,
      distanceKm: assignment.distanceKm,
    });

    safeEmitToCustomer(
      assignedOrder._id,
      "order_assigned",
      {
        order: assignedOrder,
        rider,
        distanceKm: assignment.distanceKm,
      }
    );

    return res.status(200).json({
      success: true,
      message: "Order accepted and rider assigned successfully.",
      order: assignedOrder,
      rider,
      distanceKm: assignment.distanceKm,
    });
  } catch (error) {
    console.error("ACCEPT ORDER ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to accept order.",
    });
  }
};

// ==========================================
// 7. CANCEL ORDER (Admin)
// ==========================================

export const cancelOrder = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order ID.",
      });
    }

    const previousOrder = await Order.findOneAndUpdate(
      {
        _id: id,
        orderStatus: {
          $in: ["placed", "accepted", "rider_assigned"],
        },
      },
      {
        $set: {
          orderStatus: "cancelled",
          cancelledAt: new Date(),
          expiresAt: null,
          assignedRider: null,
          assignedAt: null,
        },
      },
      {
        new: false,
        runValidators: true,
      }
    );

    if (!previousOrder) {
      return res.status(400).json({
        success: false,
        message: "Order not found or cannot be cancelled.",
      });
    }

    const assignedRiderId = previousOrder.assignedRider;

    if (assignedRiderId) {
      try {
        await releaseRiderOrderSlot(assignedRiderId);
      } catch (releaseError) {
        console.error(
          "RIDER SLOT RELEASE ERROR:",
          releaseError.message
        );
      }
    }

    const cancelledOrder = await Order.findById(id);

    safeEmitToAdmin("order_cancelled", cancelledOrder);

    safeEmitToCustomer(
      cancelledOrder._id,
      "order_cancelled",
      cancelledOrder
    );

    if (assignedRiderId) {
      safeEmitToRider(
        assignedRiderId,
        "order_cancelled",
        cancelledOrder
      );
    }

    return res.status(200).json({
      success: true,
      message: "Order cancelled successfully.",
      order: cancelledOrder,
    });
  } catch (error) {
    console.error("CANCEL ORDER ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to cancel order.",
    });
  }
};

// ==========================================
// 8. GET RIDER ACTIVE ORDERS
// ==========================================

export const getRiderOrders = async (req, res) => {
  try {
    const orders = await Order.find({
      assignedRider: req.user._id,
      orderStatus: {
        $in: ["rider_assigned", "picked_up"],
      },
    })
      .populate("customerId", "username email")
      .populate("createdBy", "username email")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: orders.length,
      orders,
    });
  } catch (error) {
    console.error("GET RIDER ORDERS ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch rider orders.",
    });
  }
};

// ==========================================
// 9. UPDATE ORDER STATUS (Rider)
// ==========================================

export const updateOrderStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { orderStatus: nextStatus } = req.body;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order ID.",
      });
    }

    const allowedTransitions = {
      picked_up: "rider_assigned",
      delivered: "picked_up",
    };

    const previousStatus = allowedTransitions[nextStatus];

    if (!previousStatus) {
      return res.status(400).json({
        success: false,
        message: "Invalid order status transition.",
      });
    }

    const currentTime = new Date();

    const updateFields = {
      orderStatus: nextStatus,
    };

    if (nextStatus === "picked_up") {
      updateFields.pickedUpAt = currentTime;
    }

    if (nextStatus === "delivered") {
      updateFields.deliveredAt = currentTime;
    }

    const order = await Order.findOneAndUpdate(
      {
        _id: id,
        assignedRider: req.user._id,
        orderStatus: previousStatus,
      },
      {
        $set: updateFields,
      },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!order) {
      return res.status(400).json({
        success: false,
        message: "Order not found or invalid status transition.",
      });
    }

    if (nextStatus === "delivered") {
      try {
        await releaseRiderOrderSlot(req.user._id);
      } catch (releaseError) {
        console.error(
          "RIDER SLOT RELEASE ERROR:",
          releaseError.message
        );
      }
    }

    safeEmitToAdmin("order_status_updated", order);

    safeEmitToRider(
      req.user._id,
      "order_status_updated",
      order
    );

    safeEmitToCustomer(
      order._id,
      "order_status_updated",
      order
    );

    return res.status(200).json({
      success: true,
      message: `Order status updated to ${nextStatus}.`,
      order,
    });
  } catch (error) {
    console.error("UPDATE ORDER STATUS ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update order status.",
    });
  }
};
