/**
 * =========================================================
 *  AssetFlow - Auth Middleware
 *  OWNER (commit as): Member 1 - Backend Lead
 * =========================================================
 */
const { db } = require("./store");

function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization || "";
  const token = authHeader.replace("Bearer ", "");
  const userId = db.sessions[token];
  if (!token || !userId) {
    return res.status(401).json({ error: "Not authenticated. Please log in." });
  }
  const user = db.users.find((u) => u.id === userId);
  if (!user || user.status !== "Active") {
    return res.status(401).json({ error: "Session invalid or account inactive." });
  }
  req.user = user;
  next();
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: `Requires one of roles: ${roles.join(", ")}` });
    }
    next();
  };
}

module.exports = { requireAuth, requireRole };
