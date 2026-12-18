
import { Server } from "socket.io";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";

import appConfig from "../config/config.js";
import User from "../models/user.model.js";
import Order from "../models/order.model.js";
import Session from "../models/session.model.js";

let io;

// ==========================================
// 1. SOCKET AUTHENTICATION
// ==========================================

const socketAuthMiddleware = async (socket, next) => {
  try {
    const token = socket.handshake.auth?.token;

    if (!token) {
      return next(new Error("Authentication required."));
    }

    const decoded = jwt.verify(token, appConfig.JWT_SECRET);

    if (!decoded.userId || !decoded.sessionId) {
      return next(new Error("Invalid authentication token."));
    }

    const user = await User.findById(decoded.userId)
      .select("-passwordHash");

    if (!user || !user.isVerified) {
      return next(new Error("Invalid user account."));
    }

    const session = await Session.findOne({
      _id: decoded.sessionId,
      userId: user._id,
      revoked: false,
      expiresAt: { $gt: new Date() },
    });

    if (!session) {
      return next(new Error("Session expired or revoked."));
    }

    socket.data.user = user;
    socket.data.sessionId = session._id;

    next();
  } catch (error) {
    console.error("SOCKET AUTH ERROR:", error.message);
    next(new Error("Socket authentication failed."));
  }
};

// ==========================================
// 2. NORMALIZE ORDER ID
// ==========================================

const normalizeOrderId = (payload) => {
  const orderId =
    typeof payload === "string"
      ? payload
      : payload?.orderId;

  if (
    typeof orderId !== "string" ||
    !mongoose.isValidObjectId(orderId)
  ) {
    return null;
  }

  return orderId;
};

// ==========================================
// 3. INITIALIZE SOCKET.IO
// ==========================================

export const initializeSocket = (httpServer) => {
  io = new Server(httpServer, {
    cors: {
      origin:
        process.env.CLIENT_URL || "http://localhost:5173",
      methods: ["GET", "POST"],
      credentials: true,
    },
  });

  io.use(socketAuthMiddleware);

  io.on("connection", (socket) => {
    const user = socket.data.user;
    const userId = user._id.toString();

    console.log("Authenticated socket:", socket.id);

    // ======================================
    // ADMIN ROOM
    // ======================================

    if (user.role === "admin") {
      socket.join("admin_room");

      console.log("Admin joined:", userId);
    }

    // ======================================
    // RIDER ROOM
    // ======================================

    if (user.role === "user" && user.isRider === true) {
      socket.join(`rider_${userId}`);

      console.log("Rider joined:", userId);
    }

    // ======================================
    // CUSTOMER JOINS ORDER TRACKING ROOM
    // ======================================

    socket.on(
      "join_order_tracking",
      async (payload, callback) => {
        const respond = (result) => {
          if (typeof callback === "function") {
            callback(result);
          }
        };

        try {
          // Only normal customers can join.
          if (user.role !== "user" || user.isRider === true) {
            return respond({
              success: false,
              message: "Only customers can join order tracking.",
            });
          }

          const orderId = normalizeOrderId(payload);

          if (!orderId) {
            return respond({
              success: false,
              message: "Invalid order ID.",
            });
          }

          // Verify ownership and active order status.
          const order = await Order.findOne({
            _id: orderId,
            customerId: user._id,
            orderStatus: {
              $in: [
                "placed",
                "accepted",
                "rider_assigned",
                "picked_up",
              ],
            },
          }).select("_id orderStatus assignedRider");

          if (!order) {
            return respond({
              success: false,
              message: "Active tracking order not found.",
            });
          }

          const roomName = `order_${order._id}`;

          await socket.join(roomName);

          console.log(
            `Customer ${userId} joined tracking room ${roomName}`
          );

          return respond({
            success: true,
            message: "Joined order tracking successfully.",
            orderId: order._id.toString(),
            orderStatus: order.orderStatus,
          });
        } catch (error) {
          console.error(
            "JOIN ORDER TRACKING ERROR:",
            error.message
          );

          return respond({
            success: false,
            message: "Unable to join order tracking.",
          });
        }
      }
    );

    // ======================================
    // CUSTOMER LEAVES TRACKING ROOM
    // ======================================

    socket.on("leave_order_tracking", async (payload) => {
      try {
        const orderId = normalizeOrderId(payload);

        if (!orderId) {
          return;
        }

        await socket.leave(`order_${orderId}`);

        console.log(
          `Socket ${socket.id} left order_${orderId}`
        );
      } catch (error) {
        console.error(
          "LEAVE ORDER TRACKING ERROR:",
          error.message
        );
      }
    });

    // ======================================
    // DISCONNECT
    // ======================================

    socket.on("disconnect", (reason) => {
      console.log(
        `Socket disconnected: ${socket.id}`,
        reason
      );
    });
  });

  console.log("Socket.IO initialized");

  return io;
};

// ==========================================
// 4. GET SOCKET INSTANCE
// ==========================================

export const getIO = () => {
  if (!io) {
    throw new Error("Socket.IO has not been initialized");
  }

  return io;
};

// ==========================================
// 5. EMIT TO ADMIN
// ==========================================

export const emitToAdmin = (event, data) => {
  if (io) {
    io.to("admin_room").emit(event, data);
  }
};

// ==========================================
// 6. EMIT TO SPECIFIC RIDER
// ==========================================

export const emitToRider = (riderId, event, data) => {
  if (io && riderId) {
    io.to(`rider_${riderId.toString()}`).emit(event, data);
  }
};

// ==========================================
// 7. EMIT TO ORDER CUSTOMER
// ==========================================

export const emitToOrderCustomer = (orderId, event, data) => {
  if (io && orderId) {
    io.to(`order_${orderId.toString()}`).emit(event, data);
  }
};

// ==========================================
// 8. EMIT TO EVERYONE
// ==========================================

export const emitToAll = (event, data) => {
  if (io) {
    io.emit(event, data);
  }
};
