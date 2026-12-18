
import User from "../models/user.model.js";
import Order from "../models/order.model.js";

import {
  emitToAdmin,
  emitToRider,
  emitToOrderCustomer,
} from "./socket.service.js";

import {
  releaseRiderOrderSlot,
} from "./riderAssignment.service.js";

// ==========================================
// CONFIGURATION
// ==========================================

const CHECK_INTERVAL = 1000;
const RIDER_SPEED_KMH = 18;

let movementInterval = null;
let isProcessing = false;

// ==========================================
// 1. CALCULATE DISTANCE (HAVERSINE)
// ==========================================

const calculateDistance = (lat1, lon1, lat2, lon2) => {
  const earthRadius = 6371;

  const toRadians = (degrees) => (degrees * Math.PI) / 180;

  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLon / 2) ** 2;

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return earthRadius * c;
};

// ==========================================
// 2. VALIDATE LOCATION
// ==========================================

const isValidLocation = (location) => {
  return (
    location &&
    typeof location.latitude === "number" &&
    typeof location.longitude === "number" &&
    Number.isFinite(location.latitude) &&
    Number.isFinite(location.longitude) &&
    location.latitude >= -90 &&
    location.latitude <= 90 &&
    location.longitude >= -180 &&
    location.longitude <= 180
  );
};

// ==========================================
// 3. MOVE RIDER TOWARDS DESTINATION
// ==========================================

const moveTowardsDestination = (currentLocation, destination) => {
  const distance = calculateDistance(
    currentLocation.latitude,
    currentLocation.longitude,
    destination.latitude,
    destination.longitude
  );

  if (distance <= 0.005) {
    return {
      latitude: destination.latitude,
      longitude: destination.longitude,
      reached: true,
    };
  }

  const distancePerTick = RIDER_SPEED_KMH / 3600;

  const ratio = Math.min(1, distancePerTick / distance);

  const latitude =
    currentLocation.latitude +
    (destination.latitude - currentLocation.latitude) * ratio;

  const longitude =
    currentLocation.longitude +
    (destination.longitude - currentLocation.longitude) * ratio;

  const newDistance = calculateDistance(
    latitude,
    longitude,
    destination.latitude,
    destination.longitude
  );

  const reached = newDistance <= 0.005;

  return {
    latitude: reached ? destination.latitude : latitude,
    longitude: reached ? destination.longitude : longitude,
    reached,
  };
};

// ==========================================
// 4. SAFE SOCKET EMISSION
// ==========================================

const notifyAdmin = (event, data) => {
  try {
    emitToAdmin(event, data);
  } catch (error) {
    console.error("Admin socket error:", error.message);
  }
};

const notifyRider = (riderId, event, data) => {
  try {
    emitToRider(riderId, event, data);
  } catch (error) {
    console.error("Rider socket error:", error.message);
  }
};

const notifyOrderCustomer = (orderId, event, data) => {
  try {
    emitToOrderCustomer(orderId, event, data);
  } catch (error) {
    console.error("Customer socket error:", error.message);
  }
};

// ==========================================
// 5. UPDATE RIDER LOCATION
// ==========================================

const updateRiderLocation = async (rider, newLocation, orderId) => {
  const updatedRider = await User.findOneAndUpdate(
    {
      _id: rider._id,
      isRider: true,
    },
    {
      $set: {
        currentLocation: {
          latitude: newLocation.latitude,
          longitude: newLocation.longitude,
        },
        lastLocationUpdatedAt: new Date(),
      },
    },
    {
      new: true,
    }
  ).select(
    "_id username currentLocation lastLocationUpdatedAt"
  );

  if (!updatedRider) {
    return null;
  }

  const locationData = {
    orderId: orderId.toString(),
    riderId: updatedRider._id.toString(),
    username: updatedRider.username,
    currentLocation: {
      latitude: updatedRider.currentLocation.latitude,
      longitude: updatedRider.currentLocation.longitude,
    },
    updatedAt: updatedRider.lastLocationUpdatedAt,
  };

  notifyAdmin("rider_location_updated", locationData);

  notifyRider(
    updatedRider._id,
    "rider_location_updated",
    locationData
  );

  notifyOrderCustomer(
    orderId,
    "rider_location_updated",
    locationData
  );

  return updatedRider;
};

// ==========================================
// 6. CHANGE ORDER STATUS
// ==========================================

const updateOrderStatus = async (order, nextStatus, riderId) => {
  const timestampField = {
    picked_up: "pickedUpAt",
    delivered: "deliveredAt",
  };

  const updateData = {
    orderStatus: nextStatus,
    [timestampField[nextStatus]]: new Date(),
  };

  const updatedOrder = await Order.findOneAndUpdate(
    {
      _id: order._id,
      assignedRider: riderId,
      orderStatus: order.orderStatus,
    },
    {
      $set: updateData,
    },
    {
      new: true,
      runValidators: true,
    }
  ).populate("assignedRider", "username email currentLocation");

  if (!updatedOrder) {
    return null;
  }

  // Release rider capacity after successful delivery.
  if (nextStatus === "delivered") {
    try {
      await releaseRiderOrderSlot(riderId);
    } catch (error) {
      console.error(
        "RIDER SLOT RELEASE ERROR:",
        error.message
      );
    }
  }

  notifyAdmin("order_status_updated", updatedOrder);

  notifyRider(
    riderId,
    "order_status_updated",
    updatedOrder
  );

  notifyOrderCustomer(
    updatedOrder._id,
    "order_status_updated",
    updatedOrder
  );

  return updatedOrder;
};

// ==========================================
// 7. PROCESS ONE RIDER'S ACTIVE ORDER
// ==========================================

const processRiderMovement = async (order) => {
  const rider = await User.findOne({
    _id: order.assignedRider,
    isRider: true,
  }).select(
    "_id username currentLocation activeOrdersCount"
  );

  if (!rider) {
    return;
  }

  const currentLocation = rider.currentLocation;

  if (!isValidLocation(currentLocation)) {
    console.warn(
      "Rider has invalid location:",
      rider._id.toString()
    );

    return;
  }

  let destination;

  if (order.orderStatus === "rider_assigned") {
    destination = order.storeLocation;
  } else if (order.orderStatus === "picked_up") {
    destination = order.deliveryLocation;
  }

  if (!isValidLocation(destination)) {
    console.error("Invalid order destination:", order._id);
    return;
  }

  const nextLocation = moveTowardsDestination(
    currentLocation,
    destination
  );

  const updatedRider = await updateRiderLocation(
    rider,
    nextLocation,
    order._id
  );

  if (!updatedRider) {
    return;
  }

  // ========================================
  // STORE REACHED
  // ========================================

  if (
    nextLocation.reached &&
    order.orderStatus === "rider_assigned"
  ) {
    const updatedOrder = await updateOrderStatus(
      order,
      "picked_up",
      rider._id
    );

    if (updatedOrder) {
      console.log(
        `Rider ${rider.username} reached store for order ${order._id}`
      );
    }
  }

  // ========================================
  // CUSTOMER REACHED
  // ========================================

  else if (
    nextLocation.reached &&
    order.orderStatus === "picked_up"
  ) {
    const updatedOrder = await updateOrderStatus(
      order,
      "delivered",
      rider._id
    );

    if (updatedOrder) {
      console.log(
        `Rider ${rider.username} delivered order ${order._id}`
      );
    }
  }
};

// ==========================================
// 8. MAIN MOVEMENT LOOP
// ==========================================

const runMovementCycle = async () => {
  if (isProcessing) {
    return;
  }

  isProcessing = true;

  try {
    const activeOrders = await Order.find({
      orderStatus: {
        $in: ["rider_assigned", "picked_up"],
      },
      assignedRider: {
        $ne: null,
      },
    })
      .sort({
        assignedAt: 1,
        createdAt: 1,
      })
      .select(
        "_id assignedRider orderStatus storeLocation deliveryLocation assignedAt createdAt"
      );

    const riderOrders = new Map();

    for (const order of activeOrders) {
      const riderId = order.assignedRider.toString();

      if (!riderOrders.has(riderId)) {
        riderOrders.set(riderId, order);
      }
    }

    for (const order of riderOrders.values()) {
      try {
        await processRiderMovement(order);
      } catch (error) {
        console.error(
          `Movement error for order ${order._id}:`,
          error.message
        );
      }
    }
  } catch (error) {
    console.error("RIDER MOVEMENT SERVICE ERROR:", error);
  } finally {
    isProcessing = false;
  }
};

// ==========================================
// 9. START RIDER MOVEMENT SERVICE
// ==========================================

export const startRiderMovementService = () => {
  if (movementInterval) {
    console.log("Rider movement service already running.");
    return;
  }

  console.log("Rider movement service started.");

  runMovementCycle();

  movementInterval = setInterval(
    runMovementCycle,
    CHECK_INTERVAL
  );
};

// ==========================================
// 10. STOP RIDER MOVEMENT SERVICE
// ==========================================

export const stopRiderMovementService = () => {
  if (movementInterval) {
    clearInterval(movementInterval);
    movementInterval = null;

    console.log("Rider movement service stopped.");
  }
};
