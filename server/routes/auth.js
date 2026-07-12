/**
 * =========================================================
 *  AssetFlow - Auth Routes  (Screen 1: Login / Signup)
 *  OWNER (commit as): Member 1 - Backend Lead
 * =========================================================
 * - Signup always creates an "Employee" account. No self-elevation.
 * - Admin promotes Employees to Department Head / Asset Manager
 *   from the Employee Directory (see routes/org.js).
 */
const express = require("express");
const crypto = require("crypto");
const { db, save, genId, hashPassword, logActivity } = require("../store");
const { requireAuth } = require("../middleware");

const router = express.Router();

router.post("/signup", (req, res) => {
  const { name, email, password, departmentId } = req.body;
  if (!name || !email || !password) {
    return res.status(400).json({ error: "Name, email and password are required." });
  }
  if (db.users.find((u) => u.email.toLowerCase() === email.toLowerCase())) {
    return res.status(409).json({ error: "An account with this email already exists." });
  }
  const user = {
    id: genId("usr"),
    name,
    email,
    passwordHash: hashPassword(password),
    role: "Employee", // enforced - no role selection at signup
    departmentId: departmentId || null,
    status: "Active",
    createdAt: new Date().toISOString(),
  };
  db.users.push(user);
  save();
  logActivity(user.id, "Signed up", "Account");
  const { passwordHash, ...safeUser } = user;
  res.status(201).json({ user: safeUser });
});

router.post("/login", (req, res) => {
  const { email, password } = req.body;
  const user = db.users.find((u) => u.email.toLowerCase() === (email || "").toLowerCase());
  if (!user || user.passwordHash !== hashPassword(password || "")) {
    return res.status(401).json({ error: "Invalid email or password." });
  }
  if (user.status !== "Active") {
    return res.status(403).json({ error: "This account is deactivated. Contact Admin." });
  }
  const token = crypto.randomBytes(24).toString("hex");
  db.sessions[token] = user.id;
  save();
  logActivity(user.id, "Logged in", "Account");
  const { passwordHash, ...safeUser } = user;
  res.json({ token, user: safeUser });
});

router.post("/logout", requireAuth, (req, res) => {
  const authHeader = req.headers.authorization || "";
  const token = authHeader.replace("Bearer ", "");
  delete db.sessions[token];
  save();
  res.json({ ok: true });
});

// Simple "forgot password" simulation (hackathon scope - no email service)
router.post("/forgot-password", (req, res) => {
  const { email } = req.body;
  const user = db.users.find((u) => u.email.toLowerCase() === (email || "").toLowerCase());
  if (!user) return res.status(404).json({ error: "No account found with that email." });
  const tempPassword = Math.random().toString(36).slice(-8);
  user.passwordHash = hashPassword(tempPassword);
  save();
  // In production this would be emailed. For the demo we return it directly.
  res.json({ message: "Password reset (demo mode - no email service).", tempPassword });
});

router.get("/me", requireAuth, (req, res) => {
  const { passwordHash, ...safeUser } = req.user;
  res.json({ user: safeUser });
});

module.exports = router;
