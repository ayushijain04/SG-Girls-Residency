import "dotenv/config";
import express from "express";
import cors from "cors";
import connectDB from "./config/db.js";
import authRoutes from "./routes/auth.js";
import roomRoutes from "./routes/rooms.js";
import enquiryRoutes from "./routes/enquiries.js";
import residentRoutes from "./routes/residents.js";
import complaintRoutes from "./routes/complaints.js";
import paymentRoutes from "./routes/payments.js";
import notificationRoutes from "./routes/notifications.js";
import { startRentJobs } from "./jobs/rentJobs.js";
import { checkMessaging } from "./utils/notify.js";

const app = express();

// Websites allowed to call this server. CLIENT_URL can list several, separated by commas.
// A trailing slash is ignored, and any localhost port is allowed while developing.
const allowedOrigins = (process.env.CLIENT_URL || "http://localhost:5173")
  .split(",")
  .map((o) => o.trim().replace(/\/+$/, ""))
  .filter(Boolean);
const isLocalhost = (origin) => /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);

app.use(
  cors({
    origin(origin, callback) {
      const ok =
        !origin ||
        allowedOrigins.includes(origin) ||
        (process.env.NODE_ENV !== "production" && isLocalhost(origin));
      if (!ok) console.warn(`Blocked request from ${origin}. Add it to CLIENT_URL in server/.env`);
      callback(null, ok);
    },
  })
);
app.use(express.json());

app.get("/api/health", (req, res) => res.json({ ok: true }));
app.use("/api/auth", authRoutes);
app.use("/api/rooms", roomRoutes);
app.use("/api/enquiries", enquiryRoutes);
app.use("/api/residents", residentRoutes);
app.use("/api/complaints", complaintRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/notifications", notificationRoutes);

// Central error handler
app.use((err, req, res, next) => {
  if (err.code === "LIMIT_UNEXPECTED_FILE") {
    return res.status(400).json({ message: "You can upload at most 4 photos per room" });
  }
  if (err.code === "LIMIT_FILE_SIZE") {
    return res.status(400).json({ message: "Each photo must be smaller than 5 MB" });
  }
  console.error(err);
  res.status(err.status || 500).json({ message: err.message || "Something went wrong" });
});

const PORT = process.env.PORT || 5000;
connectDB().then(() => {
  app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
  checkMessaging();
  startRentJobs();
});
