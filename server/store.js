/**
 * =========================================================
 *  AssetFlow - Data Store
 *  OWNER (commit as): Member 1 - Backend Lead
 * =========================================================
 * Simple JSON-file based "database". No external DB needed —
 * perfect for a hackathon demo. Data lives in /data/db.json
 * and is loaded into memory on boot, saved after every write.
 */

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const DB_PATH = path.join(__dirname, "..", "data", "db.json");

function hashPassword(pw) {
  return crypto.createHash("sha256").update(pw).digest("hex");
}

function genId(prefix) {
  return `${prefix}-${crypto.randomBytes(4).toString("hex")}`;
}

function assetTag(seq) {
  return `AF-${String(seq).padStart(4, "0")}`;
}

function nowISO() {
  return new Date().toISOString();
}

// ---------- Seed data ----------
function seed() {
  const adminId = genId("usr");
  const data = {
    seq: { asset: 1 },
    sessions: {}, // token -> userId
    users: [
      {
        id: adminId,
        name: "System Admin",
        email: "admin@assetflow.com",
        passwordHash: hashPassword("admin123"),
        role: "Admin",
        departmentId: null,
        status: "Active",
        createdAt: nowISO(),
      },
    ],
    departments: [],
    categories: [
      { id: genId("cat"), name: "Electronics", fields: ["Warranty Period"] },
      { id: genId("cat"), name: "Furniture", fields: [] },
      { id: genId("cat"), name: "Vehicles", fields: ["Insurance Expiry"] },
    ],
    assets: [],
    allocations: [],
    bookings: [],
    maintenanceRequests: [],
    auditCycles: [],
    notifications: [],
    activityLog: [],
  };
  return data;
}

let db;
if (fs.existsSync(DB_PATH)) {
  db = JSON.parse(fs.readFileSync(DB_PATH, "utf-8"));
} else {
  db = seed();
  save();
}

function save() {
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2));
}

function logActivity(userId, action, target) {
  db.activityLog.unshift({
    id: genId("log"),
    userId,
    action,
    target,
    timestamp: nowISO(),
  });
  save();
}

function notify(userId, message, type) {
  db.notifications.unshift({
    id: genId("ntf"),
    userId,
    message,
    type,
    read: false,
    createdAt: nowISO(),
  });
  save();
}

module.exports = {
  db,
  save,
  genId,
  assetTag,
  nowISO,
  hashPassword,
  logActivity,
  notify,
};
