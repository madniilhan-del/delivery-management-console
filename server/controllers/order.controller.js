
import mongoose from "mongoose";
import Order from "../models/order.model.js";

// ==========================================
// 1. CREATE ORDER (Admin Only)
// ==========================================
export const createOrder = async (req, res) => {
  try {
    const {
      customerName,
      deliveryAddress,
      storeLocation,
      deliveryLocation,
      totalAmount,
    } = req.body;

    if (
      !customerName ||
      !deliveryAddress ||
      !storeLocation ||
      !deliveryLocation ||
      totalAmount === undefined
    ) {
      return res.status(400).json({
        success: false,
        message: "All required fields must be provided",
      });
    }

    const validLocation = (location) =>
      location &&
      Number.isFinite(location.latitude) &&
      Number.isFinite(location.longitude) &&
      location.latitude >= -90 &&
      location.latitude <= 90 &&
      location.longitude >= -180 &&
      location.longitude <= 180;

    if (
      !validLocation(storeLocation) ||
      !validLocation(deliveryLocation)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid store or delivery coordinates",
      });
    }

    if (!Number.isFinite(totalAmount) || totalAmount < 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid total amount",
      });
    }

    const order = await Order.create({
      customerName,
      deliveryAddress,
      storeLocation,
      deliveryLocation,
      totalAmount,
      createdBy: req.user._id,
    });

    return res.status(201).json({
      success: true,
      message: "Order created successfully",
      order,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to create order",
      error: error.message,
    });
  }
};

// ==========================================
// 2. GET ALL ORDERS (Admin)
// ==========================================
export const getAllOrders = async (req, res) => {
  try {
    const orders = await Order.find()
      .populate("assignedRider", "username email")
      .populate("createdBy", "username email")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: orders.length,
      orders,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch orders",
      error: error.message,
    });
  }
};

// ==========================================
// 3. GET SINGLE ORDER
// ==========================================
export const getOrderById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order ID",
      });
    }

    const order = await Order.findById(id)
      .populate("assignedRider", "username email")
      .populate("createdBy", "username email");

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    return res.status(200).json({
      success: true,
      order,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch order",
      error: error.message,
    });
  }
};

// ==========================================
// 4. UPDATE ORDER (Admin)
// ==========================================
export const updateOrder = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order ID",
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
        message: "No valid fields provided for update",
      });
    }

    if (
      updates.customerName !== undefined &&
      (typeof updates.customerName !== "string" ||
        !updates.customerName.trim())
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid customer name",
      });
    }

    if (
      updates.deliveryAddress !== undefined &&
      (typeof updates.deliveryAddress !== "string" ||
        !updates.deliveryAddress.trim())
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid delivery address",
      });
    }

    if (updates.totalAmount !== undefined &&
      (!Number.isFinite(updates.totalAmount) ||
        updates.totalAmount < 0)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid total amount",
      });
    }

    const validLocation = (location) =>
      location &&
      Number.isFinite(location.latitude) &&
      Number.isFinite(location.longitude) &&
      location.latitude >= -90 &&
      location.latitude <= 90 &&
      location.longitude >= -180 &&
      location.longitude <= 180;

    if (
      (updates.storeLocation !== undefined &&
        !validLocation(updates.storeLocation)) ||
      (updates.deliveryLocation !== undefined &&
        !validLocation(updates.deliveryLocation))
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid coordinates",
      });
    }

    if (updates.customerName) {
      updates.customerName = updates.customerName.trim();
    }

    if (updates.deliveryAddress) {
      updates.deliveryAddress = updates.deliveryAddress.trim();
    }

    const order = await Order.findByIdAndUpdate(
      id,
      { $set: updates },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Order updated successfully",
      order,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to update order",
      error: error.message,
    });
  }
};

// ==========================================
// 5. CANCEL ORDER (Admin)
// ==========================================
export const cancelOrder = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order ID",
      });
    }

    const order = await Order.findOneAndUpdate(
      {
        _id: id,
        orderStatus: { $in: ["pending", "assigned"] },
      },
      {
        $set: {
          orderStatus: "cancelled",
          cancelledAt: new Date(),
          assignedRider: null,
          assignedAt: null,
        },
      },
      { new: true }
    );

    if (!order) {
      return res.status(400).json({
        success: false,
        message: "Order not found or cannot be cancelled",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Order cancelled successfully",
      order,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to cancel order",
      error: error.message,
    });
  }
};

// ==========================================
// 6. GET RIDER ASSIGNED ORDERS
// ==========================================
export const getRiderOrders = async (req, res) => {
  try {
    const orders = await Order.find({
      assignedRider: req.user._id,
    }).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: orders.length,
      orders,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch rider orders",
      error: error.message,
    });
  }
};

// ==========================================
// 7. UPDATE ORDER STATUS
// ==========================================
export const updateOrderStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { orderStatus } = req.body;

    const allowedTransitions = {
      assigned: ["picked_up"],
      picked_up: ["in_transit"],
      in_transit: ["delivered"],
    };

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order ID",
      });
    }

    if (!allowedTransitions[orderStatus]) {
      return res.status(400).json({
        success: false,
        message: "Invalid order status transition",
      });
    }

    const order = await Order.findOne({
      _id: id,
      assignedRider: req.user._id,
      orderStatus: Object.keys(allowedTransitions).find(
        (status) => allowedTransitions[status].includes(orderStatus)
      ),
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found or invalid status transition",
      });
    }

    order.orderStatus = orderStatus;

    if (orderStatus === "delivered") {
      order.deliveredAt = new Date();
    }

    await order.save();

    return res.status(200).json({
      success: true,
      message: "Order status updated successfully",
      order,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to update order status",
      error: error.message,
    });
  }
};
