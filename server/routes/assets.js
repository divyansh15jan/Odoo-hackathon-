/**
 * =========================================================
 *  AssetFlow - Asset Registration & Directory View (Screen 4)
 *  OWNER (commit as): Member 2 - Assets & Allocation
 * =========================================================
 */
async function renderAssets(root) {
  const [{ assets }, { categories }] = await Promise.all([API.get("/assets"), API.get("/org/categories")]);

  root.innerHTML = `
    <h1>Asset Registration & Directory</h1>
    <p class="subtitle">Register assets and search/track them centrally</p>

    <div class="card">
      <h2 style="margin-top:0;">Register New Asset</h2>
      <form id="asset-form" class="form-grid">
        <label>Name <input name="name" required /></label>
        <label>Category
          <select name="categoryId" required>
            ${categories.map((c) => `<option value="${c.id}">${c.name}</option>`).join("")}
          </select>
        </label>
        <label>Serial Number <input name="serial" required /></label>
        <label>Acquisition Date <input type="date" name="acquisitionDate" /></label>
        <label>Acquisition Cost <input type="number" name="cost" step="0.01" /></label>
        <label>Condition <input name="condition" placeholder="Good" /></label>
        <label>Location <input name="location" /></label>
        <label class="flex" style="flex-direction:row;align-items:center;">
          <input type="checkbox" name="bookable" style="width:auto;" /> Shared / Bookable resource
        </label>
        <div class="form-actions"><button class="btn primary">Register Asset</button></div>
      </form>
    </div>

    <div class="card">
      <h2 style="margin-top:0;">Search Assets</h2>
      <input id="asset-search" placeholder="Search by tag, serial, or name…" style="width:100%;margin-bottom:12px;" />
      <table><thead><tr><th>Tag</th><th>Name</th><th>Category</th><th>Status</th><th>Location</th><th>Bookable</th><th></th></tr></thead>
        <tbody id="asset-rows"></tbody>
      </table>
    </div>
  `;

  const renderRows = (list) => {
    document.getElementById("asset-rows").innerHTML =
      list
        .map(
          (a) => `<tr>
            <td>${a.tag}</td><td>${a.name}</td>
            <td>${categories.find((c) => c.id === a.categoryId)?.name || "—"}</td>
            <td>${pillHTML(a.status)}</td><td>${a.location || "—"}</td>
            <td>${a.bookable ? "Yes" : "No"}</td>
            <td><button class="btn small" data-view-asset="${a.id}">History</button></td>
          </tr>`
        )
        .join("") || `<tr><td colspan="7" class="empty">No assets found</td></tr>`;
    document.querySelectorAll("[data-view-asset]").forEach((btn) => {
      btn.onclick = () => showAssetHistory(btn.dataset.viewAsset);
    });
  };
  renderRows(assets);

  document.getElementById("asset-search").oninput = (e) => {
    const term = e.target.value.toLowerCase();
    renderRows(
      assets.filter(
        (a) => a.tag.toLowerCase().includes(term) || a.serial.toLowerCase().includes(term) || a.name.toLowerCase().includes(term)
      )
    );
  };

  document.getElementById("asset-form").onsubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const payload = {
      name: fd.get("name"),
      categoryId: fd.get("categoryId"),
      serial: fd.get("serial"),
      acquisitionDate: fd.get("acquisitionDate") || undefined,
      cost: parseFloat(fd.get("cost")) || 0,
      condition: fd.get("condition") || "Good",
      location: fd.get("location") || "",
      bookable: fd.get("bookable") === "on",
    };
    try {
      const { asset } = await API.post("/assets", payload);
      showToast(`Asset ${asset.tag} registered`);
      renderAssets(document.getElementById("view-root"));
    } catch (err) { showToast(err.message, true); }
  };
}

async function showAssetHistory(assetId) {
  const { statusHistory, allocations, maintenance } = await API.get(`/assets/${assetId}/history`);
  const lines = [
    "STATUS HISTORY:",
    ...statusHistory.map((h) => `  ${fmtDate(h.at)} — ${h.event} (${h.status})`),
    "",
    "ALLOCATIONS:",
    ...(allocations.length ? allocations.map((a) => `  ${a.holderType} ${a.holderId} — ${a.status}`) : ["  none"]),
    "",
    "MAINTENANCE:",
    ...(maintenance.length ? maintenance.map((m) => `  ${m.issue} — ${m.status}`) : ["  none"]),
  ];
  alert(lines.join("\n"));
}
