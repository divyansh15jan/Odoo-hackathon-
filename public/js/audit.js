/**
 * =========================================================
 *  AssetFlow - Asset Audit View (Screen 8)
 *  OWNER (commit as): Member 4 - Audit, Reports & Notifications
 * =========================================================
 */
async function renderAudit(root) {
  const [{ cycles }, { assets }, { employees }, { departments }] = await Promise.all([
    API.get("/audits"),
    API.get("/assets"),
    API.get("/org/employees"),
    API.get("/org/departments"),
  ]);
  const canManage = ["Admin", "Asset Manager"].includes(CURRENT_USER.role);

  root.innerHTML = `
    <h1>Asset Audit</h1>
    <p class="subtitle">Run structured verification cycles instead of a single form</p>

    ${
      canManage
        ? `<div class="card">
            <h2 style="margin-top:0;">Create Audit Cycle</h2>
            <form id="audit-form" class="form-grid">
              <label>Scope name <input name="scope" placeholder="Q3 IT Equipment Audit" required /></label>
              <label>Department (optional)
                <select name="departmentId"><option value="">All</option>${departments.map((d) => `<option value="${d.id}">${d.name}</option>`).join("")}</select>
              </label>
              <label>Start Date <input type="date" name="startDate" /></label>
              <label>End Date <input type="date" name="endDate" /></label>
              <label style="grid-column:1/-1;">Auditors
                <select name="auditorIds" multiple size="4">
                  ${employees.map((e) => `<option value="${e.id}">${e.name}</option>`).join("")}
                </select>
              </label>
              <div class="form-actions"><button class="btn primary">Create Cycle</button></div>
            </form>
          </div>`
        : ""
    }

    <div class="card">
      <h2 style="margin-top:0;">Audit Cycles</h2>
      ${
        cycles.length === 0
          ? `<div class="empty">No audit cycles yet</div>`
          : cycles
              .map(
                (c) => `
        <div class="card" style="background:#fafbfc;">
          <div class="flex between">
            <div><b>${c.scope}</b> ${pillHTML(c.status)} <span class="muted small">${c.startDate || ""} → ${c.endDate || ""}</span></div>
            ${c.status === "Open" && canManage ? `<button class="btn small danger" data-close="${c.id}">Close Cycle</button>` : ""}
          </div>
          <table style="margin-top:10px;"><thead><tr><th>Asset</th><th>Result</th><th>Notes</th>${c.status === "Open" ? "<th>Mark</th>" : ""}</tr></thead>
            <tbody>
              ${c.items
                .map(
                  (i) => `<tr>
                    <td>${assets.find((a) => a.id === i.assetId)?.tag || i.assetId}</td>
                    <td>${i.result ? pillHTML(i.result) : "—"}</td>
                    <td>${i.notes || "—"}</td>
                    ${
                      c.status === "Open"
                        ? `<td>
                        <button class="btn small" data-mark="${c.id}|${i.assetId}|Verified">Verified</button>
                        <button class="btn small" data-mark="${c.id}|${i.assetId}|Missing">Missing</button>
                        <button class="btn small" data-mark="${c.id}|${i.assetId}|Damaged">Damaged</button>
                      </td>`
                        : ""
                    }
                  </tr>`
                )
                .join("")}
            </tbody>
          </table>
        </div>`
              )
              .join("")
      }
    </div>
  `;

  if (canManage) {
    const form = document.getElementById("audit-form");
    if (form) {
      form.onsubmit = async (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const auditorIds = Array.from(form.auditorIds.selectedOptions).map((o) => o.value);
        try {
          await API.post("/audits", {
            scope: fd.get("scope"),
            departmentId: fd.get("departmentId") || null,
            startDate: fd.get("startDate"),
            endDate: fd.get("endDate"),
            auditorIds,
          });
          showToast("Audit cycle created");
          renderAudit(document.getElementById("view-root"));
        } catch (err) { showToast(err.message, true); }
      };
    }
  }

  document.querySelectorAll("[data-mark]").forEach((btn) => {
    btn.onclick = async () => {
      const [cycleId, assetId, result] = btn.dataset.mark.split("|");
      const notes = result !== "Verified" ? prompt(`Notes for ${result}:`, "") : "";
      await API.put(`/audits/${cycleId}/items/${assetId}`, { result, notes: notes || "" });
      showToast(`Marked ${result}`);
      renderAudit(document.getElementById("view-root"));
    };
  });

  document.querySelectorAll("[data-close]").forEach((btn) => {
    btn.onclick = async () => {
      if (!confirm("Close this audit cycle? This locks it and updates asset statuses for discrepancies.")) return;
      await API.put(`/audits/${btn.dataset.close}/close`);
      showToast("Audit cycle closed");
      renderAudit(document.getElementById("view-root"));
    };
  });
}
