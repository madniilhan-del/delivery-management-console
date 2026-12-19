
import express from "express";
import cors from "cors";
import morgan from "morgan";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import http from "http";
import userRoutes from "./routes/user.routes.js"
import connectDB from "./config/db.js";
import appconfig from "./config/config.js";

import authRoutes from "./routes/auth.routes.js";
import orderRoutes from "./routes/order.routes.js";
import adminrequestRoutes from "./routes/adminRequest.routes.js";

import {
  startAutoCancelService,
} from "./Services/autoCancel.service.js";

import {
  startRiderMovementService,
} from "./Services/riderMovement.service.js";

import {
  initializeSocket,
} from "./Services/socket.service.js";

const app = express();

// ======================================
// 1. MIDDLEWARE
// ======================================

const allowedOrigins = [
  "http://localhost:5173",
  "https://delivery-management-console-blue.vercel.app",
]

app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
  })
);

app.use(helmet());
app.use(cookieParser());
app.use(morgan("dev"));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ======================================
// 2. ROUTES
// ======================================

app.use("/auth", authRoutes);
app.use("/orders", orderRoutes);
app.use("/admin-requests",adminrequestRoutes);
app.use("/users",userRoutes);
// ======================================
// 3. HTTP SERVER
// ======================================

const httpServer = http.createServer(app);

// ======================================
// 4. SERVER START
// ======================================

const PORT = appconfig.PORT || 5000;

const startServer = async () => {
  try {
    // Connect MongoDB first
    await connectDB();

    console.log("MongoDB connected successfully.");

    // Initialize Socket.IO
    initializeSocket(httpServer);

    // Start background services
    startAutoCancelService();
    startRiderMovementService();

    // Start HTTP server
    httpServer.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });

  } catch (error) {
    console.error("Server startup failed:", error);
    process.exit(1);
  }
};

startServer();

export default app;
