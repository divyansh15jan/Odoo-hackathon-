/**
 * =========================================================
 *  AssetFlow - Maintenance Management (Screen 7)
 *  OWNER (commit as): Member 3 - Booking & Maintenance
 * =========================================================
 * Workflow: Pending -> Approved/Rejected -> Technician Assigned
 *           -> In Progress -> Resolved
 * Asset auto-flips to "Under Maintenance" on approval and back
 * to "Available" on resolution.
 */
const express = require("express");
const { db, save, genId, nowISO, logActivity, notify } = require("../store");
const { requireAuth, requireRole } = require("../middleware");

const router = express.Router();

router.get("/", requireAuth, (req, res) => {
  res.json({ requests: db.maintenanceRequests });
});

router.post("/", requireAuth, (req, res) => {
  const { assetId, issue, priority, photo } = req.body;
  const asset = db.assets.find((a) => a.id === assetId);
  if (!asset) return res.status(404).json({ error: "Asset not found." });
  const request = {
    id: genId("mnt"),
    assetId,
    raisedBy: req.user.id,
    issue,
    priority: priority || "Medium",
    photo: photo || null,
    status: "Pending",
    technician: null,
    history: [{ status: "Pending", at: nowISO(), by: req.user.id }],
  };
  db.maintenanceRequests.push(request);
  save();
  logActivity(req.user.id, `Raised maintenance request for ${asset.tag}`, asset.tag);
  res.status(201).json({ request });
});

router.put("/:id/decision", requireAuth, requireRole("Admin", "Asset Manager"), (req, res) => {
  const request = db.maintenanceRequests.find((m) => m.id === req.params.id);
  if (!request) return res.status(404).json({ error: "Maintenance request not found." });
  const { decision } = req.body; // "Approved" | "Rejected"
  if (request.status !== "Pending") {
    return res.status(400).json({ error: `Request is already ${request.status}.` });
  }
  request.status = decision;
  request.history.push({ status: decision, at: nowISO(), by: req.user.id });

  const asset = db.assets.find((a) => a.id === request.assetId);
  if (decision === "Approved") {
    asset.status = "Under Maintenance";
    asset.history.push({ event: "Maintenance approved", status: "Under Maintenance", at: nowISO(), by: req.user.id });
  }
  save();
  logActivity(req.user.id, `${decision} maintenance request`, asset.tag);
  notify(request.raisedBy, `Your maintenance request for ${asset.tag} was ${decision.toLowerCase()}.`, `Maintenance ${decision}`);
  res.json({ request });
});

router.put("/:id/assign-technician", requireAuth, requireRole("Admin", "Asset Manager"), (req, res) => {
  const request = db.maintenanceRequests.find((m) => m.id === req.params.id);
  if (!request) return res.status(404).json({ error: "Maintenance request not found." });
  if (request.status !== "Approved") return res.status(400).json({ error: "Request must be Approved first." });
  request.technician = req.body.technician || "Unassigned Tech";
  request.status = "Technician Assigned";
  request.history.push({ status: "Technician Assigned", at: nowISO(), by: req.user.id });
  save();
  res.json({ request });
});

router.put("/:id/start", requireAuth, requireRole("Admin", "Asset Manager"), (req, res) => {
  const request = db.maintenanceRequests.find((m) => m.id === req.params.id);
  if (!request) return res.status(404).json({ error: "Maintenance request not found." });
  request.status = "In Progress";
  request.history.push({ status: "In Progress", at: nowISO(), by: req.user.id });
  save();
  res.json({ request });
});

router.put("/:id/resolve", requireAuth, requireRole("Admin", "Asset Manager"), (req, res) => {
  const request = db.maintenanceRequests.find((m) => m.id === req.params.id);
  if (!request) return res.status(404).json({ error: "Maintenance request not found." });
  request.status = "Resolved";
  request.history.push({ status: "Resolved", at: nowISO(), by: req.user.id });

  const asset = db.assets.find((a) => a.id === request.assetId);
  asset.status = "Available";
  asset.history.push({ event: "Maintenance resolved", status: "Available", at: nowISO(), by: req.user.id });
  save();
  logActivity(req.user.id, `Resolved maintenance for ${asset.tag}`, asset.tag);
  notify(request.raisedBy, `Maintenance on ${asset.tag} is resolved. Asset is available again.`, "Maintenance Resolved");
  res.json({ request, asset });
});

module.exports = router;
