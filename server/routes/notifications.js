/**
 * =========================================================
 *  AssetFlow - Dashboard KPIs, Notifications, Activity Log,
 *              Reports & Analytics (Screens 2, 9, 10)
 *  OWNER (commit as): Member 4 - Audit, Reports & Notifications
 * =========================================================
 */
const express = require("express");
const { db, save } = require("../store");
const { requireAuth } = require("../middleware");

const router = express.Router();

/* ---------------- Dashboard KPIs (Screen 2) ---------------- */
router.get("/dashboard", requireAuth, (req, res) => {
  const today = new Date();
  const assetsAvailable = db.assets.filter((a) => a.status === "Available").length;
  const assetsAllocated = db.assets.filter((a) => a.status === "Allocated").length;
  const maintenanceToday = db.maintenanceRequests.filter(
    (m) => new Date(m.history[0]?.at).toDateString() === today.toDateString()
  ).length;
  const activeBookings = db.bookings.filter((b) => b.status !== "Cancelled" && new Date(b.end) > today).length;
  const pendingTransfers = db.allocations.reduce(
    (sum, a) => sum + a.transferHistory.filter((t) => t.status === "Requested").length,
    0
  );
  const overdueReturns = db.allocations.filter(
    (a) => a.status === "Active" && a.expectedReturnDate && new Date(a.expectedReturnDate) < today
  );
  const upcomingReturns = db.allocations.filter(
    (a) =>
      a.status === "Active" &&
      a.expectedReturnDate &&
      new Date(a.expectedReturnDate) >= today &&
      new Date(a.expectedReturnDate) < new Date(today.getTime() + 7 * 86400000)
  );

  res.json({
    kpis: {
      assetsAvailable,
      assetsAllocated,
      maintenanceToday,
      activeBookings,
      pendingTransfers,
      upcomingReturnsCount: upcomingReturns.length,
    },
    overdueReturns,
    upcomingReturns,
  });
});

/* ---------------- Notifications (Screen 10) ---------------- */
router.get("/notifications", requireAuth, (req, res) => {
  const mine = db.notifications.filter((n) => n.userId === req.user.id);
  res.json({ notifications: mine });
});

router.put("/notifications/:id/read", requireAuth, (req, res) => {
  const n = db.notifications.find((n) => n.id === req.params.id);
  if (!n) return res.status(404).json({ error: "Notification not found." });
  n.read = true;
  save();
  res.json({ notification: n });
});

/* ---------------- Activity Log (Screen 10) ---------------- */
router.get("/activity-log", requireAuth, (req, res) => {
  res.json({ log: db.activityLog.slice(0, 200) });
});

/* ---------------- Reports & Analytics (Screen 9) ---------------- */
router.get("/reports/summary", requireAuth, (req, res) => {
  // Asset utilization: allocation count per asset
  const utilization = db.assets.map((a) => ({
    assetId: a.id,
    tag: a.tag,
    name: a.name,
    allocationCount: db.allocations.filter((al) => al.assetId === a.id).length,
    bookingCount: db.bookings.filter((b) => b.assetId === a.id).length,
    status: a.status,
  }));

  // Maintenance frequency by category
  const maintenanceByCategory = {};
  db.maintenanceRequests.forEach((m) => {
    const asset = db.assets.find((a) => a.id === m.assetId);
    if (!asset) return;
    const cat = db.categories.find((c) => c.id === asset.categoryId)?.name || "Unknown";
    maintenanceByCategory[cat] = (maintenanceByCategory[cat] || 0) + 1;
  });

  // Department-wise allocation summary
  const deptSummary = {};
  db.allocations
    .filter((a) => a.status === "Active" && a.holderType === "Department")
    .forEach((a) => {
      const dept = db.departments.find((d) => d.id === a.holderId)?.name || "Unknown";
      deptSummary[dept] = (deptSummary[dept] || 0) + 1;
    });

  // Booking heatmap - bookings grouped by hour of day
  const heatmap = Array(24).fill(0);
  db.bookings.forEach((b) => {
    if (b.status === "Cancelled") return;
    const hour = new Date(b.start).getHours();
    heatmap[hour]++;
  });

  // Assets nearing retirement (simple heuristic: >5 maintenance events)
  const nearingRetirement = db.assets.filter(
    (a) => db.maintenanceRequests.filter((m) => m.assetId === a.id).length >= 3
  );

  res.json({
    utilization,
    maintenanceByCategory,
    deptSummary,
    heatmap,
    nearingRetirement: nearingRetirement.map((a) => ({ id: a.id, tag: a.tag, name: a.name })),
  });
});

module.exports = router;
