/**
 * =========================================================
 *  AssetFlow - Asset Allocation & Transfer (Screen 5)
 *  OWNER (commit as): Member 2 - Assets & Allocation
 * =========================================================
 * Conflict rule: an asset already Allocated cannot be re-allocated.
 * The requester is shown who currently holds it and offered a
 * Transfer Request instead.
 * Transfer workflow: Requested -> Approved -> Re-allocated
 */
const express = require("express");
const { db, save, genId, nowISO, logActivity, notify } = require("../store");
const { requireAuth, requireRole } = require("../middleware");

const router = express.Router();

router.get("/", requireAuth, (req, res) => {
  res.json({ allocations: db.allocations });
});

// Allocate an available asset to an employee or department
router.post("/", requireAuth, requireRole("Admin", "Asset Manager", "Department Head"), (req, res) => {
  const { assetId, holderType, holderId, expectedReturnDate } = req.body;
  const asset = db.assets.find((a) => a.id === assetId);
  if (!asset) return res.status(404).json({ error: "Asset not found." });

  if (asset.status === "Allocated") {
    const current = db.allocations.find((a) => a.assetId === assetId && a.status === "Active");
    const holderName =
      current?.holderType === "Employee"
        ? db.users.find((u) => u.id === current.holderId)?.name
        : db.departments.find((d) => d.id === current?.holderId)?.name;
    return res.status(409).json({
      error: `This asset is currently held by ${holderName || "someone else"}.`,
      conflict: true,
      currentHolder: holderName,
      currentAllocationId: current?.id,
    });
  }
  if (asset.status !== "Available") {
    return res.status(400).json({ error: `Asset is ${asset.status}, cannot allocate.` });
  }

  const allocation = {
    id: genId("alc"),
    assetId,
    holderType, // "Employee" | "Department"
    holderId,
    allocatedDate: nowISO(),
    expectedReturnDate: expectedReturnDate || null,
    status: "Active",
    transferHistory: [],
  };
  db.allocations.push(allocation);
  asset.status = "Allocated";
  asset.departmentId = holderType === "Department" ? holderId : asset.departmentId;
  asset.history.push({ event: "Allocated", status: "Allocated", at: nowISO(), by: req.user.id });
  save();
  logActivity(req.user.id, `Allocated ${asset.tag}`, holderId);
  if (holderType === "Employee") notify(holderId, `Asset ${asset.tag} (${asset.name}) has been assigned to you.`, "Asset Assigned");
  res.status(201).json({ allocation });
});

// Request a transfer of an already-allocated asset
router.post("/transfer-request", requireAuth, (req, res) => {
  const { allocationId, toHolderType, toHolderId, reason } = req.body;
  const allocation = db.allocations.find((a) => a.id === allocationId && a.status === "Active");
  if (!allocation) return res.status(404).json({ error: "Active allocation not found." });

  const transfer = {
    id: genId("trf"),
    fromHolderId: allocation.holderId,
    toHolderType,
    toHolderId,
    reason: reason || "",
    status: "Requested",
    requestedBy: req.user.id,
    requestedAt: nowISO(),
  };
  allocation.transferHistory.push(transfer);
  save();
  logActivity(req.user.id, "Requested asset transfer", allocation.assetId);
  res.status(201).json({ transfer, allocation });
});

// Approve/reject a transfer (Asset Manager / Department Head)
router.put(
  "/transfer-request/:allocationId/:transferId",
  requireAuth,
  requireRole("Admin", "Asset Manager", "Department Head"),
  (req, res) => {
    const { decision } = req.body; // "Approved" | "Rejected"
    const allocation = db.allocations.find((a) => a.id === req.params.allocationId);
    if (!allocation) return res.status(404).json({ error: "Allocation not found." });
    const transfer = allocation.transferHistory.find((t) => t.id === req.params.transferId);
    if (!transfer) return res.status(404).json({ error: "Transfer request not found." });

    transfer.status = decision;
    transfer.decidedBy = req.user.id;
    transfer.decidedAt = nowISO();

    if (decision === "Approved") {
      allocation.holderType = transfer.toHolderType;
      allocation.holderId = transfer.toHolderId;
      transfer.status = "Re-allocated";
      const asset = db.assets.find((a) => a.id === allocation.assetId);
      asset.history.push({ event: "Transferred", status: "Allocated", at: nowISO(), by: req.user.id });
      if (transfer.toHolderType === "Employee") {
        notify(transfer.toHolderId, `Asset transfer approved — a new asset has been assigned to you.`, "Transfer Approved");
      }
    }
    save();
    logActivity(req.user.id, `${decision} transfer request`, allocation.assetId);
    res.json({ allocation });
  }
);

// Return an asset
router.post("/:id/return", requireAuth, (req, res) => {
  const allocation = db.allocations.find((a) => a.id === req.params.id && a.status === "Active");
  if (!allocation) return res.status(404).json({ error: "Active allocation not found." });
  const { conditionNotes } = req.body;

  allocation.status = "Returned";
  allocation.returnedAt = nowISO();
  allocation.conditionNotes = conditionNotes || "";

  const asset = db.assets.find((a) => a.id === allocation.assetId);
  asset.status = "Available";
  asset.condition = conditionNotes ? conditionNotes.slice(0, 60) : asset.condition;
  asset.history.push({ event: "Returned", status: "Available", at: nowISO(), by: req.user.id });
  save();
  logActivity(req.user.id, `Returned ${asset.tag}`, asset.tag);
  res.json({ allocation, asset });
});

// Overdue allocations (feeds dashboard + notifications)
router.get("/overdue", requireAuth, (req, res) => {
  const today = new Date();
  const overdue = db.allocations.filter(
    (a) =>
      a.status === "Active" &&
      a.expectedReturnDate &&
      new Date(a.expectedReturnDate) < today
  );
  res.json({ overdue });
});

module.exports = router;
