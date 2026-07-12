/**
 * =========================================================
 *  AssetFlow - Maintenance Management View (Screen 7)
 *  OWNER (commit as): Member 3 - Booking & Maintenance
 * =========================================================
 */
async function renderMaintenance(root) {
  const [{ assets }, { requests }] = await Promise.all([API.get("/assets"), API.get("/maintenance")]);
  const canManage = ["Admin", "Asset Manager"].includes(CURRENT_USER.role);

  root.innerHTML = `
    <h1>Maintenance Management</h1>
    <p class="subtitle">Route repairs through approval before work starts</p>

    <div class="card">
      <h2 style="margin-top:0;">Raise Maintenance Request</h2>
      <form id="maint-form" class="form-grid">
        <label>Asset
          <select name="assetId" required>
            ${assets.map((a) => `<option value="${a.id}">${a.tag} — ${a.name}</option>`).join("")}
          </select>
        </label>
        <label>Priority
          <select name="priority"><option>Low</option><option selected>Medium</option><option>High</option><option>Critical</option></select>
        </label>
        <label style="grid-column:1/-1;">Describe the issue <textarea name="issue" rows="2" required></textarea></label>
        <div class="form-actions"><button class="btn primary">Submit Request</button></div>
      </form>
    </div>

    <div class="card">
      <h2 style="margin-top:0;">Requests</h2>
      <table><thead><tr><th>Asset</th><th>Issue</th><th>Priority</th><th>Status</th><th>Technician</th>${canManage ? "<th>Actions</th>" : ""}</tr></thead>
        <tbody>
          ${requests
            .map(
              (r) => `<tr>
                <td>${assets.find((a) => a.id === r.assetId)?.tag || r.assetId}</td>
                <td>${r.issue}</td><td>${r.priority}</td><td>${pillHTML(r.status)}</td>
                <td>${r.technician || "—"}</td>
                ${canManage ? `<td>${maintActions(r)}</td>` : ""}
              </tr>`
            )
            .join("") || `<tr><td colspan="6" class="empty">No requests</td></tr>`}
        </tbody>
      </table>
    </div>
  `;

  document.getElementById("maint-form").onsubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    try {
      await API.post("/maintenance", { assetId: fd.get("assetId"), issue: fd.get("issue"), priority: fd.get("priority") });
      showToast("Maintenance request submitted");
      renderMaintenance(document.getElementById("view-root"));
    } catch (err) { showToast(err.message, true); }
  };

  if (canManage) {
    document.querySelectorAll("[data-approve],[data-reject],[data-assign],[data-start],[data-resolve]").forEach((btn) => {
      btn.onclick = async () => {
        try {
          if (btn.dataset.approve) await API.put(`/maintenance/${btn.dataset.approve}/decision`, { decision: "Approved" });
          if (btn.dataset.reject) await API.put(`/maintenance/${btn.dataset.reject}/decision`, { decision: "Rejected" });
          if (btn.dataset.assign) {
            const tech = prompt("Technician name:", "John (In-house)");
            if (!tech) return;
            await API.put(`/maintenance/${btn.dataset.assign}/assign-technician`, { technician: tech });
          }
          if (btn.dataset.start) await API.put(`/maintenance/${btn.dataset.start}/start`);
          if (btn.dataset.resolve) await API.put(`/maintenance/${btn.dataset.resolve}/resolve`);
          renderMaintenance(document.getElementById("view-root"));
        } catch (err) { showToast(err.message, true); }
      };
    });
  }
}

function maintActions(r) {
  if (r.status === "Pending") return `<button class="btn small" data-approve="${r.id}">Approve</button> <button class="btn small" data-reject="${r.id}">Reject</button>`;
  if (r.status === "Approved") return `<button class="btn small" data-assign="${r.id}">Assign Technician</button>`;
  if (r.status === "Technician Assigned") return `<button class="btn small" data-start="${r.id}">Start Work</button>`;
  if (r.status === "In Progress") return `<button class="btn small" data-resolve="${r.id}">Mark Resolved</button>`;
  return "—";
}
