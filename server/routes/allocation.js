/**
 * =========================================================
 *  AssetFlow - Asset Allocation & Transfer View (Screen 5)
 *  OWNER (commit as): Member 2 - Assets & Allocation
 * =========================================================
 */
async function renderAllocation(root) {
  const [{ assets }, { allocations }, { employees }, { departments }] = await Promise.all([
    API.get("/assets"),
    API.get("/allocations"),
    API.get("/org/employees"),
    API.get("/org/departments"),
  ]);
  const nameOf = (type, id) =>
    type === "Employee" ? employees.find((e) => e.id === id)?.name : departments.find((d) => d.id === id)?.name;
  const tagOf = (assetId) => assets.find((a) => a.id === assetId)?.tag || assetId;

  root.innerHTML = `
    <h1>Asset Allocation & Transfer</h1>
    <p class="subtitle">Manage who holds what, with explicit conflict rules</p>

    <div class="card">
      <h2 style="margin-top:0;">Allocate an Asset</h2>
      <form id="alloc-form" class="form-grid">
        <label>Asset
          <select name="assetId" required>
            ${assets.map((a) => `<option value="${a.id}">${a.tag} — ${a.name} (${a.status})</option>`).join("")}
          </select>
        </label>
        <label>Allocate To
          <select name="holderType" id="holderType">
            <option value="Employee">Employee</option>
            <option value="Department">Department</option>
          </select>
        </label>
        <label id="holderIdLabel">Employee
          <select name="holderId" id="holderId">
            ${employees.map((e) => `<option value="${e.id}">${e.name}</option>`).join("")}
          </select>
        </label>
        <label>Expected Return Date <input type="date" name="expectedReturnDate" /></label>
        <div class="form-actions"><button class="btn primary">Allocate</button></div>
      </form>
      <p id="alloc-conflict" class="error"></p>
    </div>

    <div class="card">
      <h2 style="margin-top:0;">Active Allocations</h2>
      <table><thead><tr><th>Asset</th><th>Held By</th><th>Expected Return</th><th>Status</th><th>Actions</th></tr></thead><tbody>
        ${allocations
          .map(
            (a) => `<tr>
              <td>${tagOf(a.assetId)}</td><td>${a.holderType}: ${nameOf(a.holderType, a.holderId) || "—"}</td>
              <td>${fmtDate(a.expectedReturnDate)}</td><td>${pillHTML(a.status)}</td>
              <td>${
                a.status === "Active"
                  ? `<button class="btn small" data-return="${a.id}">Return</button>
                     <button class="btn small" data-transfer="${a.id}">Transfer</button>`
                  : "—"
              }</td>
            </tr>`
          )
          .join("") || `<tr><td colspan="5" class="empty">No allocations yet</td></tr>`}
      </tbody></table>
    </div>
  `;

  document.getElementById("holderType").onchange = (e) => {
    const isEmp = e.target.value === "Employee";
    document.getElementById("holderIdLabel").firstChild.textContent = isEmp ? "Employee" : "Department";
    document.getElementById("holderId").innerHTML = (isEmp ? employees : departments)
      .map((x) => `<option value="${x.id}">${x.name}</option>`)
      .join("");
  };

  document.getElementById("alloc-form").onsubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const conflictEl = document.getElementById("alloc-conflict");
    conflictEl.textContent = "";
    try {
      await API.post("/allocations", {
        assetId: fd.get("assetId"),
        holderType: fd.get("holderType"),
        holderId: fd.get("holderId"),
        expectedReturnDate: fd.get("expectedReturnDate") || null,
      });
      showToast("Asset allocated");
      renderAllocation(document.getElementById("view-root"));
    } catch (err) {
      if (err.data?.conflict) {
        conflictEl.textContent = `${err.message} Use the Transfer button on that allocation instead.`;
      } else {
        conflictEl.textContent = err.message;
      }
    }
  };

  document.querySelectorAll("[data-return]").forEach((btn) => {
    btn.onclick = async () => {
      const notes = prompt("Condition check-in notes (optional):", "Good condition");
      await API.post(`/allocations/${btn.dataset.return}/return`, { conditionNotes: notes || "" });
      showToast("Asset returned");
      renderAllocation(document.getElementById("view-root"));
    };
  });

  document.querySelectorAll("[data-transfer]").forEach((btn) => {
    btn.onclick = async () => {
      const empId = prompt("Employee ID to transfer to:\n" + employees.map((e) => `${e.id} = ${e.name}`).join("\n"));
      if (!empId) return;
      try {
        await API.post("/allocations/transfer-request", {
          allocationId: btn.dataset.transfer,
          toHolderType: "Employee",
          toHolderId: empId,
          reason: "Requested via UI",
        });
        showToast("Transfer requested — awaiting approval");
      } catch (err) { showToast(err.message, true); }
    };
  });
}
