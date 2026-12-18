
import mongoose from "mongoose";

// ==========================================
// LOCATION SUB-SCHEMA
// ==========================================

const locationSchema = new mongoose.Schema(
  {
    latitude: {
      type: Number,
      required: true,
      min: -90,
      max: 90,
    },

    longitude: {
      type: Number,
      required: true,
      min: -180,
      max: 180,
    },
  },
  {
    _id: false,
  }
);

// ==========================================
// ORDER SCHEMA
// ==========================================

const orderSchema = new mongoose.Schema(
  {
    // ==========================================
    // CUSTOMER DETAILS
    // ==========================================

    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    customerName: {
      type: String,
      required: true,
      trim: true,
    },

    deliveryAddress: {
      type: String,
      required: true,
      trim: true,
    },

    // ==========================================
    // STORE GPS LOCATION
    // ==========================================

    storeLocation: {
      type: locationSchema,
      required: true,
    },

    // ==========================================
    // CUSTOMER DELIVERY GPS LOCATION
    // ==========================================

    deliveryLocation: {
      type: locationSchema,
      required: true,
    },

    // ==========================================
    // ORDER AMOUNT
    // ==========================================

    totalAmount: {
      type: Number,
      required: true,
      min: 0,
    },

    // ==========================================
    // ORDER LIFECYCLE
    // ==========================================

    orderStatus: {
      type: String,
      enum: [
        "placed",
        "accepted",
        "rider_assigned",
        "picked_up",
        "delivered",
        "cancelled",
      ],
      default: "placed",
      index: true,
    },

    // ==========================================
    // ASSIGNED RIDER
    // ==========================================

    assignedRider: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    // ==========================================
    // ORDER TIMESTAMPS
    // ==========================================

    acceptedAt: {
      type: Date,
      default: null,
    },

    assignedAt: {
      type: Date,
      default: null,
    },

    pickedUpAt: {
      type: Date,
      default: null,
    },

    deliveredAt: {
      type: Date,
      default: null,
    },

    cancelledAt: {
      type: Date,
      default: null,
    },

    // ==========================================
    // AUTO CANCELLATION
    // ==========================================

    expiresAt: {
      type: Date,
      default: () => new Date(Date.now() + 2 * 60 * 1000),
      index: true,
    },

    // ==========================================
    // ORDER CREATOR
    // ==========================================

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

// ==========================================
// INDEXES
// ==========================================

orderSchema.index({
  orderStatus: 1,
  expiresAt: 1,
});

orderSchema.index({
  assignedRider: 1,
  orderStatus: 1,
});

orderSchema.index({
  customerId: 1,
  createdAt: -1,
});

orderSchema.index({
  createdAt: -1,
});

// ==========================================
// MODEL
// ==========================================

const Order = mongoose.model("Order", orderSchema);

export default Order;
