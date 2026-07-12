/**
 * =========================================================
 *  AssetFlow - Resource Booking (Screen 6)
 *  OWNER (commit as): Member 3 - Booking & Maintenance
 * =========================================================
 * Overlap rule: two bookings for the same asset cannot overlap.
 * [start, end) semantics: a booking ending at 10:00 does NOT
 * conflict with one starting at 10:00.
 */
const express = require("express");
const { db, save, genId, nowISO, logActivity, notify } = require("../store");
const { requireAuth } = require("../middleware");

const router = express.Router();

function overlaps(aStart, aEnd, bStart, bEnd) {
  return aStart < bEnd && bStart < aEnd;
}

function computeStatus(booking) {
  const now = new Date();
  const start = new Date(booking.start);
  const end = new Date(booking.end);
  if (booking.status === "Cancelled") return "Cancelled";
  if (now < start) return "Upcoming";
  if (now >= start && now < end) return "Ongoing";
  return "Completed";
}

router.get("/", requireAuth, (req, res) => {
  const { assetId } = req.query;
  let bookings = db.bookings;
  if (assetId) bookings = bookings.filter((b) => b.assetId === assetId);
  bookings = bookings.map((b) => ({ ...b, status: computeStatus(b) }));
  res.json({ bookings });
});

router.post("/", requireAuth, (req, res) => {
  const { assetId, start, end } = req.body;
  const asset = db.assets.find((a) => a.id === assetId);
  if (!asset) return res.status(404).json({ error: "Asset not found." });
  if (!asset.bookable) return res.status(400).json({ error: "This asset is not marked as bookable." });

  const startDate = new Date(start);
  const endDate = new Date(end);
  if (isNaN(startDate) || isNaN(endDate) || startDate >= endDate) {
    return res.status(400).json({ error: "Invalid time range." });
  }

  const conflict = db.bookings.find(
    (b) =>
      b.assetId === assetId &&
      b.status !== "Cancelled" &&
      overlaps(startDate, endDate, new Date(b.start), new Date(b.end))
  );
  if (conflict) {
    return res.status(409).json({
      error: `Time slot conflicts with an existing booking (${new Date(conflict.start).toLocaleString()} - ${new Date(conflict.end).toLocaleString()}).`,
    });
  }

  const booking = {
    id: genId("bkg"),
    assetId,
    bookedBy: req.user.id,
    start: startDate.toISOString(),
    end: endDate.toISOString(),
    status: "Upcoming",
    createdAt: nowISO(),
  };
  db.bookings.push(booking);
  save();
  logActivity(req.user.id, `Booked ${asset.tag}`, asset.tag);
  notify(req.user.id, `Booking confirmed for ${asset.name}.`, "Booking Confirmed");
  res.status(201).json({ booking });
});

router.put("/:id/cancel", requireAuth, (req, res) => {
  const booking = db.bookings.find((b) => b.id === req.params.id);
  if (!booking) return res.status(404).json({ error: "Booking not found." });
  booking.status = "Cancelled";
  save();
  logActivity(req.user.id, "Cancelled booking", booking.assetId);
  notify(booking.bookedBy, "Your booking was cancelled.", "Booking Cancelled");
  res.json({ booking });
});

router.put("/:id/reschedule", requireAuth, (req, res) => {
  const booking = db.bookings.find((b) => b.id === req.params.id);
  if (!booking) return res.status(404).json({ error: "Booking not found." });
  const { start, end } = req.body;
  const startDate = new Date(start);
  const endDate = new Date(end);
  const conflict = db.bookings.find(
    (b) =>
      b.id !== booking.id &&
      b.assetId === booking.assetId &&
      b.status !== "Cancelled" &&
      overlaps(startDate, endDate, new Date(b.start), new Date(b.end))
  );
  if (conflict) return res.status(409).json({ error: "New time slot conflicts with an existing booking." });
  booking.start = startDate.toISOString();
  booking.end = endDate.toISOString();
  booking.status = "Upcoming";
  save();
  logActivity(req.user.id, "Rescheduled booking", booking.assetId);
  res.json({ booking });
});

module.exports = router;
