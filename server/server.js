
import express from "express";
import cors from "cors";
import morgan from "morgan";
import helmet from "helmet";
import cookieParser from "cookie-parser";

import connectDB from "./config/db.js";
import appconfig from "./config/config.js";

import authRoutes from "./routes/auth.routes.js";
import orderRoutes from "./routes/order.routes.js";

const app = express();

// ======================================
// MIDDLEWARE
// ======================================

app.use(
  cors({
    origin: appconfig.CLIENT_URL,
    credentials: true,
  })
);

app.use(helmet());

app.use(cookieParser());

app.use(morgan("dev"));

app.use(express.json());

app.use(express.urlencoded({ extended: true }));

// ======================================
// ROUTES
// ======================================

app.use("/auth", authRoutes);
app.use("/orders", orderRoutes);

// ======================================
// SERVER START
// ======================================

const PORT = appconfig.PORT || 5000;

const startServer = async () => {
  try {
    await connectDB();

    app.listen(PORT, () => {
      console.log(
        `Server is running on http://localhost:${PORT}`
      );
    });
  } catch (error) {
    console.error("Server startup failed:", error);
    process.exit(1);
  }
};

startServer();

export default app;
