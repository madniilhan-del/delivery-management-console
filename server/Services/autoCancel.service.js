
import Order from "../models/order.model.js";

import { emitToAdmin } from "./socket.service.js";

// ==========================================
// AUTO CANCEL CONFIGURATION
// ==========================================

const CHECK_INTERVAL = 10 * 1000;

let autoCancelInterval = null;
let isChecking = false;

// ==========================================
// SAFE SOCKET EVENT EMISSION
// ==========================================

const safeEmitToAdmin = (event, data) => {
  try {
    emitToAdmin(event, data);
  } catch (error) {
    console.error(
      "Socket event emission error:",
      error.message
    );
  }
};

// ==========================================
// AUTO CANCEL EXPIRED ORDERS
// ==========================================

const autoCancelExpiredOrders = async () => {
  if (isChecking) return;

  isChecking = true;

  try {
    const currentTime = new Date();

    const expiredOrders = await Order.find({
      orderStatus: "placed",
      expiresAt: {
        $lte: currentTime,
      },
    }).select("_id");

    if (expiredOrders.length === 0) {
      return;
    }

    let cancelledCount = 0;

    for (const expiredOrder of expiredOrders) {
      const cancelledOrder = await Order.findOneAndUpdate(
        {
          _id: expiredOrder._id,
          orderStatus: "placed",
          expiresAt: {
            $lte: currentTime,
          },
        },
        {
          $set: {
            orderStatus: "cancelled",
            cancelledAt: currentTime,
            expiresAt: null,
          },
        },
        {
          new: true,
          runValidators: true,
        }
      );

      if (!cancelledOrder) {
        continue;
      }

      cancelledCount++;

      console.log(
        `Order ${cancelledOrder._id} automatically cancelled`
      );

      safeEmitToAdmin("order_cancelled", {
        order: cancelledOrder,
        reason:
          "Order expired because it was not accepted in time.",
        autoCancelled: true,
      });
    }

    if (cancelledCount > 0) {
      console.log(
        `Auto-cancellation completed: ${cancelledCount} order(s)`
      );
    }
  } catch (error) {
    console.error(
      "Auto-cancellation service error:",
      error.message
    );
  } finally {
    isChecking = false;
  }
};

// ==========================================
// START AUTO CANCEL SERVICE
// ==========================================

export const startAutoCancelService = () => {
  if (autoCancelInterval) {
    console.log("Auto-cancel service is already running");
    return;
  }

  console.log("Auto-cancel service started");

  autoCancelExpiredOrders();

  autoCancelInterval = setInterval(
    autoCancelExpiredOrders,
    CHECK_INTERVAL
  );
};

// ==========================================
// STOP AUTO CANCEL SERVICE
// ==========================================

export const stopAutoCancelService = () => {
  if (autoCancelInterval) {
    clearInterval(autoCancelInterval);
    autoCancelInterval = null;

    console.log("Auto-cancel service stopped");
  }
};
