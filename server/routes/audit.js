/**
 * =========================================================
 *  AssetFlow - Asset Audit (Screen 8)
 *  OWNER (commit as): Member 4 - Audit, Reports & Notifications
 * =========================================================
 * Create cycle -> assign auditors -> mark assets
 * (Verified/Missing/Damaged) -> auto discrepancy report ->
 * close cycle (locks + updates asset statuses).
 */
const express = require("express");
const { db, save, genId, nowISO, logActivity, notify } = require("../store");
const { requireAuth, requireRole } = require("../middleware");

const router = express.Router();

router.get("/", requireAuth, (req, res) => {
  res.json({ cycles: db.auditCycles });
});

router.post("/", requireAuth, requireRole("Admin", "Asset Manager"), (req, res) => {
  const { scope, departmentId, location, startDate, endDate, auditorIds } = req.body;
  const assetsInScope = db.assets.filter((a) => {
    if (departmentId && a.departmentId !== departmentId) return false;
    if (location && a.location !== location) return false;
    return true;
  });
  const cycle = {
    id: genId("adt"),
    scope: scope || "General",
    departmentId: departmentId || null,
    location: location || null,
    startDate,
    endDate,
    auditors: auditorIds || [],
    items: assetsInScope.map((a) => ({ assetId: a.id, result: null, notes: "" })),
    status: "Open",
    createdAt: nowISO(),
    discrepancies: [],
  };
  db.auditCycles.push(cycle);
  save();
  logActivity(req.user.id, "Created audit cycle", cycle.scope);
  (auditorIds || []).forEach((id) => notify(id, `You have been assigned as auditor for cycle: ${cycle.scope}.`, "Audit Assignment"));
  res.status(201).json({ cycle });
});

// Auditor marks a single asset within a cycle
router.put("/:id/items/:assetId", requireAuth, (req, res) => {
  const cycle = db.auditCycles.find((c) => c.id === req.params.id);
  if (!cycle) return res.status(404).json({ error: "Audit cycle not found." });
  if (cycle.status === "Closed") return res.status(400).json({ error: "Audit cycle is closed." });
  const item = cycle.items.find((i) => i.assetId === req.params.assetId);
  if (!item) return res.status(404).json({ error: "Asset not part of this audit cycle." });

  const { result, notes } = req.body; // "Verified" | "Missing" | "Damaged"
  item.result = result;
  item.notes = notes || "";
  item.markedBy = req.user.id;
  item.markedAt = nowISO();

  if (result === "Missing" || result === "Damaged") {
    cycle.discrepancies = cycle.discrepancies.filter((d) => d.assetId !== item.assetId);
    cycle.discrepancies.push({ assetId: item.assetId, result, notes: item.notes });
  }
  save();
  res.json({ cycle });
});

router.get("/:id/discrepancies", requireAuth, (req, res) => {
  const cycle = db.auditCycles.find((c) => c.id === req.params.id);
  if (!cycle) return res.status(404).json({ error: "Audit cycle not found." });
  res.json({ discrepancies: cycle.discrepancies });
});

router.put("/:id/close", requireAuth, requireRole("Admin", "Asset Manager"), (req, res) => {
  const cycle = db.auditCycles.find((c) => c.id === req.params.id);
  if (!cycle) return res.status(404).json({ error: "Audit cycle not found." });
  if (cycle.status === "Closed") return res.status(400).json({ error: "Already closed." });

  cycle.items.forEach((item) => {
    const asset = db.assets.find((a) => a.id === item.assetId);
    if (!asset) return;
    if (item.result === "Missing") {
      asset.status = "Lost";
      asset.history.push({ event: "Audit: confirmed missing", status: "Lost", at: nowISO(), by: req.user.id });
    } else if (item.result === "Damaged") {
      asset.condition = "Damaged";
      asset.history.push({ event: "Audit: confirmed damaged", status: asset.status, at: nowISO(), by: req.user.id });
    }
  });

  cycle.status = "Closed";
  cycle.closedAt = nowISO();
  save();
  logActivity(req.user.id, "Closed audit cycle", cycle.scope);
  cycle.discrepancies.forEach(() =>
    notify(req.user.id, `Audit cycle "${cycle.scope}" closed with ${cycle.discrepancies.length} discrepancy(ies).`, "Audit Discrepancy Flagged")
  );
  res.json({ cycle });
});

module.exports = router;
