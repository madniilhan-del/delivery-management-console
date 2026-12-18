
import User from "../models/user.model.js";
import Order from "../models/order.model.js";

// ==========================================
// CONFIGURATION
// ==========================================

const MAX_ACTIVE_ORDERS = 2;

// ==========================================
// 1. HAVERSINE DISTANCE CALCULATION
// ==========================================

const calculateDistance = (lat1, lon1, lat2, lon2) => {
  const EARTH_RADIUS_KM = 6371;

  const toRadians = (degrees) => (degrees * Math.PI) / 180;

  const latitudeDifference = toRadians(lat2 - lat1);
  const longitudeDifference = toRadians(lon2 - lon1);

  const a =
    Math.sin(latitudeDifference / 2) ** 2 +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(longitudeDifference / 2) ** 2;

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return EARTH_RADIUS_KM * c;
};

// ==========================================
// 2. VALIDATE COORDINATES
// ==========================================

const isValidLocation = (location) => {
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

// ==========================================
// 3. FIND NEAREST AVAILABLE RIDERS
// ==========================================

const findNearestRider = async (storeLocation) => {
  if (!isValidLocation(storeLocation)) {
    throw new Error("Invalid store location.");
  }

  const riders = await User.find({
    role: "user",
    isRider: true,
    isAvailable: true,
    isVerified: true,
    activeOrdersCount: {
      $lt: MAX_ACTIVE_ORDERS,
    },
    "currentLocation.latitude": {
      $type: "number",
      $gte: -90,
      $lte: 90,
    },
    "currentLocation.longitude": {
      $type: "number",
      $gte: -180,
      $lte: 180,
    },
  }).select(
    "_id username email currentLocation activeOrdersCount"
  );

  const nearestRiders = riders
    .map((rider) => {
      const location = rider.currentLocation;

      return {
        rider,
        distance: calculateDistance(
          storeLocation.latitude,
          storeLocation.longitude,
          location.latitude,
          location.longitude
        ),
      };
    })
    .sort((a, b) => a.distance - b.distance);

  return nearestRiders;
};

// ==========================================
// 4. RELEASE RESERVED SLOT
// ==========================================

export const releaseRiderOrderSlot = async (riderId) => {
  if (!riderId) {
    return false;
  }

  const result = await User.updateOne(
    {
      _id: riderId,
      activeOrdersCount: {
        $gt: 0,
      },
    },
    {
      $inc: {
        activeOrdersCount: -1,
      },
    }
  );

  return result.modifiedCount === 1;
};

// ==========================================
// 5. AUTOMATIC RIDER ASSIGNMENT
// ==========================================

export const assignNearestRider = async (orderId) => {
  let reservedRiderId = null;
  let assignmentCompleted = false;

  try {
    const order = await Order.findOne({
      _id: orderId,
      orderStatus: "accepted",
      assignedRider: null,
    });

    if (!order) {
      return {
        success: false,
        message: "Order not found or not eligible for assignment.",
      };
    }

    const nearestRiders = await findNearestRider(
      order.storeLocation
    );

    if (!nearestRiders.length) {
      return {
        success: false,
        message: "No available rider found.",
      };
    }

    for (const candidate of nearestRiders) {
      const riderId = candidate.rider._id;

      // Atomically reserve rider capacity
      const reservedRider = await User.findOneAndUpdate(
        {
          _id: riderId,
          role: "user",
          isRider: true,
          isAvailable: true,
          isVerified: true,
          activeOrdersCount: {
            $lt: MAX_ACTIVE_ORDERS,
          },
        },
        {
          $inc: {
            activeOrdersCount: 1,
          },
        },
        {
          new: true,
        }
      );

      if (!reservedRider) {
        continue;
      }

      reservedRiderId = reservedRider._id;

      // Atomically assign the order
      const assignedOrder = await Order.findOneAndUpdate(
        {
          _id: order._id,
          orderStatus: "accepted",
          assignedRider: null,
        },
        {
          $set: {
            assignedRider: reservedRider._id,
            assignedAt: new Date(),
            orderStatus: "rider_assigned",
          },
        },
        {
          new: true,
          runValidators: true,
        }
      );

      if (!assignedOrder) {
        await releaseRiderOrderSlot(reservedRider._id);
        reservedRiderId = null;

        return {
          success: false,
          message: "Order was already assigned or changed.",
        };
      }

      assignmentCompleted = true;

      return {
        success: true,
        message: "Nearest rider assigned successfully.",
        order: assignedOrder,
        rider: {
          id: reservedRider._id,
          username: reservedRider.username,
          email: reservedRider.email,
        },
        distanceKm: Number(candidate.distance.toFixed(2)),
      };
    }

    return {
      success: false,
      message: "No rider capacity available. Try again later.",
    };
  } catch (error) {
    console.error("RIDER ASSIGNMENT ERROR:", error);

    // Compensate if slot was reserved but assignment did not complete
    if (reservedRiderId && !assignmentCompleted) {
      try {
        await releaseRiderOrderSlot(reservedRiderId);
      } catch (releaseError) {
        console.error(
          "FAILED TO RELEASE RIDER SLOT:",
          releaseError.message
        );
      }
    }

    throw error;
  }
};
