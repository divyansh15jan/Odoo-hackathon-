/**
 * =========================================================
 *  AssetFlow - Server Entry Point
 *  OWNER (commit as): Member 1 - Backend Lead
 * =========================================================
 */
const express = require("express");
const cors = require("cors");
const path = require("path");

const authRoutes = require("./routes/auth");
const orgRoutes = require("./routes/org");
const assetRoutes = require("./routes/assets");
const allocationRoutes = require("./routes/allocation");
const bookingRoutes = require("./routes/booking");
const maintenanceRoutes = require("./routes/maintenance");
const auditRoutes = require("./routes/audit");
const notificationRoutes = require("./routes/notifications");

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json({ limit: "5mb" }));

// API routes
app.use("/api/auth", authRoutes);
app.use("/api/org", orgRoutes);
app.use("/api/assets", assetRoutes);
app.use("/api/allocations", allocationRoutes);
app.use("/api/bookings", bookingRoutes);
app.use("/api/maintenance", maintenanceRoutes);
app.use("/api/audits", auditRoutes);
app.use("/api", notificationRoutes); // dashboard, notifications, activity-log, reports

// Serve frontend
app.use(express.static(path.join(__dirname, "..", "public")));
app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "..", "public", "index.html"));
});

app.listen(PORT, () => {
  console.log(`AssetFlow server running at http://localhost:${PORT}`);
  console.log(`Default admin login -> email: admin@assetflow.com | password: admin123`);
});
