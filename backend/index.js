// server.js
import dotenv from "dotenv";
dotenv.config();
import express from "express";
import cors from "cors";
import fetch from "node-fetch";
import connectDB from "./db/mongoDb.js";
import userRoutes from "./routes/user.js";
import groupRoutes from "./routes/group.js";
import expenseRoutes from "./routes/expense.js";
import promoRoutes from "./routes/promo.js";
import termsRoutes from "./routes/terms.js";
import aiRoutes from "./routes/ai.js";
import activityRoutes from "./routes/activity.js";
import { initExpenseCategorizer } from "./service/expenseCategorizer.js";
import { initBloomFilter } from "./utils/bloomFilter.js";
import session from "express-session";

const app = express();

const allowedOrigins = (process.env.ORIGIN)
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

app.use(express.json({ extended: true }));
app.use(
  cors({
    origin: allowedOrigins,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    credentials: true // Allow credentials (cookies, authorization headers, etc.)
  }));
const sessionSecret = process.env.SESSION_SECRET;
if (!sessionSecret) {
  if (process.env.NODE_ENV === "production") {
    throw new Error("SESSION_SECRET must be set in production");
  }
  console.warn("SESSION_SECRET not set — falling back to dev-only secret");
}
app.use(session({
  secret: sessionSecret || "dev-only-insecure-secret",
  resave: false,
  saveUninitialized: false,
  cookie: { maxAge: 10 * 60 * 1000 }
}));

//Ping Route
app.get("/api/ping", (req, res) => {
  res.send("ponging");
});

// Use user routes
app.use("/user", userRoutes);

//group routes
app.use("/group", groupRoutes);

//Expenses routes
app.use("/expenses", expenseRoutes);

// Promo notification route
app.use("/promo", promoRoutes);

// Terms & Conditions - Legal Versioning
app.use("/terms", termsRoutes);

// AI Features
app.use("/ai", aiRoutes);

// Activity/Notifications
app.use("/activity", activityRoutes);

// ✅ Self-ping function to prevent Render sleeping (production only)
function keepServerAwake() {
  const pingUrl = process.env.PING_URL;
  setInterval(() => {
    fetch(pingUrl)
      .then((res) => res.text())
      .then((data) => console.log("Self-ping successfully:", data))
      .catch((err) => console.log("Self-ping failed:", err.message));
  }, 5 * 60 * 1000); // every 5 minutes
}

if (process.env.NODE_ENV === "production") {
  keepServerAwake();
}

connectDB().then(async () => {
  initExpenseCategorizer();
  await initBloomFilter();
  app.listen(8000, () => {
    console.log("Server running on PORT:8000");
  });
});
