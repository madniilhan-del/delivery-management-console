
import mongoose from "mongoose";

import connectDB from "../config/db.js";
import User from "../models/user.model.js";
import Order from "../models/order.model.js";

// ==========================================
// SAMPLE LOCATIONS
// ==========================================

const storeLocation = {
  latitude: 21.1458,
  longitude: 79.0882,
};

const deliveryLocations = [
  { latitude: 21.1505, longitude: 79.0950 },
  { latitude: 21.1550, longitude: 79.0800 },
  { latitude: 21.1350, longitude: 79.1000 },
  { latitude: 21.1600, longitude: 79.1050 },
  { latitude: 21.1250, longitude: 79.0750 },
  { latitude: 21.1400, longitude: 79.0650 },
];

// ==========================================
// SEED ORDERS
// ==========================================

const seedOrders = async () => {
  try {
    await connectDB();

    console.log("Database connected...");

    // Find existing customer
    const customer = await User.findOne({
      role: "user",
      isRider: false,
    });

    // Find existing rider
    const rider = await User.findOne({
      role: "user",
      isRider: true,
    });

    // Find admin for createdBy
    const admin = await User.findOne({
      role: "admin",
    });

    if (!customer) {
      throw new Error("No customer found. Create a customer first.");
    }

    if (!admin) {
      throw new Error("No admin found. Create an admin first.");
    }

    if (!rider) {
      throw new Error("No rider found. Create a rider first.");
    }

    // Remove only previously seeded demo orders
    await Order.deleteMany({
      customerName: /^DEMO -/,
    });

    const now = new Date();

    const makeDate = (minutesAgo) =>
      new Date(now.getTime() - minutesAgo * 60 * 1000);

    const orders = [
      {
        customerId: customer._id,
        customerName: "DEMO - Pending Customer",
        deliveryAddress: "Dharampeth, Nagpur",
        storeLocation,
        deliveryLocation: deliveryLocations[0],
        totalAmount: 250,
        orderStatus: "placed",
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
        createdBy: admin._id,
      },

      {
        customerId: customer._id,
        customerName: "DEMO - Accepted Customer",
        deliveryAddress: "Sitabuldi, Nagpur",
        storeLocation,
        deliveryLocation: deliveryLocations[1],
        totalAmount: 350,
        orderStatus: "accepted",
        acceptedAt: makeDate(20),
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
        createdBy: admin._id,
      },

      {
        customerId: customer._id,
        customerName: "DEMO - Assigned Customer",
        deliveryAddress: "Sadar, Nagpur",
        storeLocation,
        deliveryLocation: deliveryLocations[2],
        totalAmount: 450,
        orderStatus: "rider_assigned",
        assignedRider: rider._id,
        acceptedAt: makeDate(30),
        assignedAt: makeDate(15),
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
        createdBy: admin._id,
      },

      {
        customerId: customer._id,
        customerName: "DEMO - Pickup Customer",
        deliveryAddress: "Civil Lines, Nagpur",
        storeLocation,
        deliveryLocation: deliveryLocations[3],
        totalAmount: 550,
        orderStatus: "picked_up",
        assignedRider: rider._id,
        acceptedAt: makeDate(60),
        assignedAt: makeDate(45),
        pickedUpAt: makeDate(20),
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
        createdBy: admin._id,
      },

      {
        customerId: customer._id,
        customerName: "DEMO - Delivered Customer",
        deliveryAddress: "Manish Nagar, Nagpur",
        storeLocation,
        deliveryLocation: deliveryLocations[4],
        totalAmount: 650,
        orderStatus: "delivered",
        assignedRider: rider._id,
        acceptedAt: makeDate(180),
        assignedAt: makeDate(160),
        pickedUpAt: makeDate(130),
        deliveredAt: makeDate(90),
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
        createdBy: admin._id,
      },

      {
        customerId: customer._id,
        customerName: "DEMO - Cancelled Customer",
        deliveryAddress: "Wardha Road, Nagpur",
        storeLocation,
        deliveryLocation: deliveryLocations[5],
        totalAmount: 200,
        orderStatus: "cancelled",
        cancelledAt: makeDate(60),
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
        createdBy: admin._id,
      },
    ];

    const createdOrders = await Order.insertMany(orders);

    console.log(`Successfully inserted ${createdOrders.length} demo orders.`);

    console.log("Customer:", customer.username);
    console.log("Rider:", rider.username);
    console.log("Admin:", admin.username);

  } catch (error) {
    console.error("Seed error:", error.message);
  } finally {
    await mongoose.disconnect();
    process.exit(0);
  }
};

seedOrders();
