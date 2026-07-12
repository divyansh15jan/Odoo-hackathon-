/**
 * =========================================================
 *  AssetFlow - Organization Setup View (Screen 3, Admin only)
 *  OWNER (commit as): Member 1 - Backend Lead
 * =========================================================
 */
let orgTab = "departments";

async function renderOrgSetup(root) {
  root.innerHTML = `
    <h1>Organization Setup</h1>
    <p class="subtitle">Admin only — master data everything else depends on</p>
    <div class="tab-strip">
      <button data-t="departments">Departments</button>
      <button data-t="categories">Asset Categories</button>
      <button data-t="employees">Employee Directory</button>
    </div>
    <div id="org-body"></div>
  `;
  root.querySelectorAll(".tab-strip button").forEach((b) => {
    b.classList.toggle("active", b.dataset.t === orgTab);
    b.onclick = () => { orgTab = b.dataset.t; renderOrgSetup(root); };
  });
  const body = document.getElementById("org-body");
  if (orgTab === "departments") return renderDepartmentsTab(body);
  if (orgTab === "categories") return renderCategoriesTab(body);
  if (orgTab === "employees") return renderEmployeesTab(body);
}

async function renderDepartmentsTab(body) {
  const { departments } = await API.get("/org/departments");
  body.innerHTML = `
    <div class="card">
      <h2 style="margin-top:0;">Add Department</h2>
      <form id="dept-form" class="form-grid">
        <label>Name <input name="name" required /></label>
        <label>Parent Department
          <select name="parentId"><option value="">None</option>
            ${departments.map((d) => `<option value="${d.id}">${d.name}</option>`).join("")}
          </select>
        </label>
        <div class="form-actions"><button class="btn primary">Add Department</button></div>
      </form>
    </div>
    <div class="card">
      <h2 style="margin-top:0;">Departments</h2>
      <table><thead><tr><th>Name</th><th>Parent</th><th>Status</th><th></th></tr></thead><tbody>
        ${departments
          .map(
            (d) => `<tr><td>${d.name}</td><td>${departments.find((p) => p.id === d.parentId)?.name || "—"}</td>
              <td>${pillHTML(d.status)}</td>
              <td><button class="btn small" data-deactivate="${d.id}">Deactivate</button></td></tr>`
          )
          .join("") || `<tr><td colspan="4" class="empty">No departments yet</td></tr>`}
      </tbody></table>
    </div>
  `;
  body.querySelector("#dept-form").onsubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    try {
      await API.post("/org/departments", { name: fd.get("name"), parentId: fd.get("parentId") || null });
      showToast("Department added");
      renderOrgSetup(document.getElementById("view-root"));
    } catch (err) { showToast(err.message, true); }
  };
  body.querySelectorAll("[data-deactivate]").forEach((btn) => {
    btn.onclick = async () => {
      await API.del(`/org/departments/${btn.dataset.deactivate}`);
      renderOrgSetup(document.getElementById("view-root"));
    };
  });
}

async function renderCategoriesTab(body) {
  const { categories } = await API.get("/org/categories");
  body.innerHTML = `
    <div class="card">
      <h2 style="margin-top:0;">Add Category</h2>
      <form id="cat-form" class="form-grid">
        <label>Name <input name="name" required /></label>
        <label>Custom Fields (comma separated) <input name="fields" placeholder="Warranty Period, Insurance" /></label>
        <div class="form-actions"><button class="btn primary">Add Category</button></div>
      </form>
    </div>
    <div class="card">
      <h2 style="margin-top:0;">Categories</h2>
      <table><thead><tr><th>Name</th><th>Custom Fields</th></tr></thead><tbody>
        ${categories.map((c) => `<tr><td>${c.name}</td><td>${(c.fields || []).join(", ") || "—"}</td></tr>`).join("")}
      </tbody></table>
    </div>
  `;
  body.querySelector("#cat-form").onsubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const fields = (fd.get("fields") || "").split(",").map((s) => s.trim()).filter(Boolean);
    try {
      await API.post("/org/categories", { name: fd.get("name"), fields });
      showToast("Category added");
      renderOrgSetup(document.getElementById("view-root"));
    } catch (err) { showToast(err.message, true); }
  };
}

async function renderEmployeesTab(body) {
  const [{ employees }, { departments }] = await Promise.all([
    API.get("/org/employees"),
    API.get("/org/departments"),
  ]);
  body.innerHTML = `
    <div class="card">
      <h2 style="margin-top:0;">Employee Directory</h2>
      <p class="muted small">This is the only place roles are assigned. Promote employees to Department Head or Asset Manager here.</p>
      <table><thead><tr><th>Name</th><th>Email</th><th>Department</th><th>Role</th><th>Status</th><th>Actions</th></tr></thead><tbody>
        ${employees
          .map(
            (e) => `<tr>
              <td>${e.name}</td><td>${e.email}</td>
              <td>${departments.find((d) => d.id === e.departmentId)?.name || "—"}</td>
              <td>${pillHTML(e.role)}</td>
              <td>${pillHTML(e.status)}</td>
              <td>
                <select data-role-select="${e.id}">
                  ${["Employee", "Department Head", "Asset Manager", "Admin"]
                    .map((r) => `<option value="${r}" ${r === e.role ? "selected" : ""}>${r}</option>`)
                    .join("")}
                </select>
              </td>
            </tr>`
          )
          .join("")}
      </tbody></table>
    </div>
  `;
  body.querySelectorAll("[data-role-select]").forEach((sel) => {
    sel.onchange = async () => {
      try {
        await API.put(`/org/employees/${sel.dataset.roleSelect}/role`, { role: sel.value });
        showToast("Role updated");
      } catch (err) { showToast(err.message, true); }
    };
  });
}
