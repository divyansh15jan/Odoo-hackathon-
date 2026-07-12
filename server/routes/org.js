/**
 * =========================================================
 *  AssetFlow - Organization Setup Routes (Screen 3, Admin only)
 *  OWNER (commit as): Member 1 - Backend Lead
 * =========================================================
 * Tab A: Departments | Tab B: Asset Categories | Tab C: Employee Directory
 */
const express = require("express");
const { db, save, genId, logActivity, notify } = require("../store");
const { requireAuth, requireRole } = require("../middleware");

const router = express.Router();

/* ---------------- Departments ---------------- */
router.get("/departments", requireAuth, (req, res) => {
  res.json({ departments: db.departments });
});

router.post("/departments", requireAuth, requireRole("Admin"), (req, res) => {
  const { name, headId, parentId } = req.body;
  if (!name) return res.status(400).json({ error: "Department name is required." });
  const dept = {
    id: genId("dep"),
    name,
    headId: headId || null,
    parentId: parentId || null,
    status: "Active",
  };
  db.departments.push(dept);
  save();
  logActivity(req.user.id, "Created department", name);
  res.status(201).json({ department: dept });
});

router.put("/departments/:id", requireAuth, requireRole("Admin"), (req, res) => {
  const dept = db.departments.find((d) => d.id === req.params.id);
  if (!dept) return res.status(404).json({ error: "Department not found." });
  Object.assign(dept, req.body);
  save();
  logActivity(req.user.id, "Updated department", dept.name);
  res.json({ department: dept });
});

router.delete("/departments/:id", requireAuth, requireRole("Admin"), (req, res) => {
  const dept = db.departments.find((d) => d.id === req.params.id);
  if (!dept) return res.status(404).json({ error: "Department not found." });
  dept.status = "Inactive";
  save();
  logActivity(req.user.id, "Deactivated department", dept.name);
  res.json({ department: dept });
});

/* ---------------- Asset Categories ---------------- */
router.get("/categories", requireAuth, (req, res) => {
  res.json({ categories: db.categories });
});

router.post("/categories", requireAuth, requireRole("Admin"), (req, res) => {
  const { name, fields } = req.body;
  if (!name) return res.status(400).json({ error: "Category name is required." });
  const cat = { id: genId("cat"), name, fields: fields || [] };
  db.categories.push(cat);
  save();
  logActivity(req.user.id, "Created category", name);
  res.status(201).json({ category: cat });
});

router.put("/categories/:id", requireAuth, requireRole("Admin"), (req, res) => {
  const cat = db.categories.find((c) => c.id === req.params.id);
  if (!cat) return res.status(404).json({ error: "Category not found." });
  Object.assign(cat, req.body);
  save();
  res.json({ category: cat });
});

/* ---------------- Employee Directory ---------------- */
router.get("/employees", requireAuth, (req, res) => {
  const employees = db.users.map(({ passwordHash, ...u }) => u);
  res.json({ employees });
});

// The ONLY place roles are assigned - Admin promotes an Employee
router.put("/employees/:id/role", requireAuth, requireRole("Admin"), (req, res) => {
  const { role } = req.body; // "Department Head" | "Asset Manager" | "Employee"
  const allowed = ["Employee", "Department Head", "Asset Manager", "Admin"];
  if (!allowed.includes(role)) return res.status(400).json({ error: "Invalid role." });
  const employee = db.users.find((u) => u.id === req.params.id);
  if (!employee) return res.status(404).json({ error: "Employee not found." });
  employee.role = role;
  save();
  logActivity(req.user.id, `Promoted ${employee.name} to ${role}`, "Employee Directory");
  notify(employee.id, `Your role was updated to ${role} by Admin.`, "Role Update");
  const { passwordHash, ...safe } = employee;
  res.json({ employee: safe });
});

router.put("/employees/:id", requireAuth, requireRole("Admin"), (req, res) => {
  const employee = db.users.find((u) => u.id === req.params.id);
  if (!employee) return res.status(404).json({ error: "Employee not found." });
  const { name, departmentId, status } = req.body;
  if (name) employee.name = name;
  if (departmentId !== undefined) employee.departmentId = departmentId;
  if (status) employee.status = status;
  save();
  logActivity(req.user.id, "Updated employee", employee.name);
  const { passwordHash, ...safe } = employee;
  res.json({ employee: safe });
});

module.exports = router;
