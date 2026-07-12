/**
 * =========================================================
 *  AssetFlow - Asset Registration & Directory (Screen 4)
 *  OWNER (commit as): Member 2 - Assets & Allocation
 * =========================================================
 * Lifecycle states: Available, Allocated, Reserved,
 *   Under Maintenance, Lost, Retired, Disposed
 */
const express = require("express");
const { db, save, genId, assetTag, nowISO, logActivity } = require("../store");
const { requireAuth, requireRole } = require("../middleware");

const router = express.Router();

const VALID_TRANSITIONS = {
  Available: ["Allocated", "Reserved", "Under Maintenance", "Lost", "Retired"],
  Allocated: ["Available", "Under Maintenance", "Lost"],
  Reserved: ["Available", "Allocated"],
  "Under Maintenance": ["Available", "Retired"],
  Lost: ["Available", "Disposed"],
  Retired: ["Disposed"],
  Disposed: [],
};

router.get("/", requireAuth, (req, res) => {
  const { q, category, status, department, location } = req.query;
  let results = [...db.assets];
  if (q) {
    const term = q.toLowerCase();
    results = results.filter(
      (a) =>
        a.tag.toLowerCase().includes(term) ||
        a.serial.toLowerCase().includes(term) ||
        a.name.toLowerCase().includes(term)
    );
  }
  if (category) results = results.filter((a) => a.categoryId === category);
  if (status) results = results.filter((a) => a.status === status);
  if (department) results = results.filter((a) => a.departmentId === department);
  if (location) results = results.filter((a) => a.location === location);
  res.json({ assets: results });
});

router.get("/:id", requireAuth, (req, res) => {
  const asset = db.assets.find((a) => a.id === req.params.id);
  if (!asset) return res.status(404).json({ error: "Asset not found." });
  res.json({ asset });
});

router.post("/", requireAuth, requireRole("Admin", "Asset Manager"), (req, res) => {
  const { name, categoryId, serial, acquisitionDate, cost, condition, location, bookable, photo } =
    req.body;
  if (!name || !categoryId || !serial) {
    return res.status(400).json({ error: "Name, category and serial number are required." });
  }
  const seq = db.seq.asset++;
  const asset = {
    id: genId("ast"),
    tag: assetTag(seq),
    name,
    categoryId,
    serial,
    acquisitionDate: acquisitionDate || nowISO(),
    cost: cost || 0,
    condition: condition || "Good",
    location: location || "",
    departmentId: null,
    bookable: !!bookable,
    photo: photo || null,
    status: "Available",
    history: [{ event: "Registered", status: "Available", at: nowISO(), by: req.user.id }],
  };
  db.assets.push(asset);
  save();
  logActivity(req.user.id, "Registered asset", asset.tag);
  res.status(201).json({ asset });
});

router.put("/:id", requireAuth, requireRole("Admin", "Asset Manager"), (req, res) => {
  const asset = db.assets.find((a) => a.id === req.params.id);
  if (!asset) return res.status(404).json({ error: "Asset not found." });
  const editable = ["name", "condition", "location", "cost", "bookable", "photo"];
  editable.forEach((f) => {
    if (req.body[f] !== undefined) asset[f] = req.body[f];
  });
  save();
  logActivity(req.user.id, "Updated asset", asset.tag);
  res.json({ asset });
});

// Explicit lifecycle transition endpoint
router.post("/:id/transition", requireAuth, requireRole("Admin", "Asset Manager"), (req, res) => {
  const asset = db.assets.find((a) => a.id === req.params.id);
  if (!asset) return res.status(404).json({ error: "Asset not found." });
  const { toStatus, reason } = req.body;
  const allowed = VALID_TRANSITIONS[asset.status] || [];
  if (!allowed.includes(toStatus)) {
    return res
      .status(400)
      .json({ error: `Cannot transition from ${asset.status} to ${toStatus}.` });
  }
  asset.status = toStatus;
  asset.history.push({ event: reason || "Status change", status: toStatus, at: nowISO(), by: req.user.id });
  save();
  logActivity(req.user.id, `Changed ${asset.tag} status to ${toStatus}`, asset.tag);
  res.json({ asset });
});

router.get("/:id/history", requireAuth, (req, res) => {
  const asset = db.assets.find((a) => a.id === req.params.id);
  if (!asset) return res.status(404).json({ error: "Asset not found." });
  const allocations = db.allocations.filter((a) => a.assetId === asset.id);
  const maintenance = db.maintenanceRequests.filter((m) => m.assetId === asset.id);
  res.json({ statusHistory: asset.history, allocations, maintenance });
});

module.exports = router;
