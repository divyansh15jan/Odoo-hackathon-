/**
 * =========================================================
 *  AssetFlow - Resource Booking View (Screen 6)
 *  OWNER (commit as): Member 3 - Booking & Maintenance
 * =========================================================
 */
async function renderBooking(root) {
  const { assets } = await API.get("/assets");
  const bookable = assets.filter((a) => a.bookable);

  root.innerHTML = `
    <h1>Resource Booking</h1>
    <p class="subtitle">Time-slot booking of shared resources with no overlaps</p>

    <div class="card">
      <h2 style="margin-top:0;">New Booking</h2>
      <form id="booking-form" class="form-grid">
        <label>Resource
          <select name="assetId" required>
            ${bookable.map((a) => `<option value="${a.id}">${a.tag} — ${a.name}</option>`).join("")}
          </select>
        </label>
        <label>Start <input type="datetime-local" name="start" required /></label>
        <label>End <input type="datetime-local" name="end" required /></label>
        <div class="form-actions"><button class="btn primary">Book</button></div>
      </form>
      <p id="booking-error" class="error"></p>
      ${bookable.length === 0 ? `<p class="muted small">No bookable resources yet — mark an asset "Shared / Bookable" on the Assets screen.</p>` : ""}
    </div>

    <div class="card">
      <h2 style="margin-top:0;">Filter by Resource</h2>
      <select id="booking-filter">
        <option value="">All resources</option>
        ${bookable.map((a) => `<option value="${a.id}">${a.tag} — ${a.name}</option>`).join("")}
      </select>
      <table style="margin-top:12px;"><thead><tr><th>Resource</th><th>Start</th><th>End</th><th>Status</th><th></th></tr></thead>
        <tbody id="booking-rows"></tbody>
      </table>
    </div>
  `;

  const loadRows = async (assetId) => {
    const { bookings } = await API.get("/bookings" + (assetId ? `?assetId=${assetId}` : ""));
    document.getElementById("booking-rows").innerHTML =
      bookings
        .map(
          (b) => `<tr>
            <td>${assets.find((a) => a.id === b.assetId)?.tag || b.assetId}</td>
            <td>${fmtDate(b.start)}</td><td>${fmtDate(b.end)}</td><td>${pillHTML(b.status)}</td>
            <td>${b.status === "Upcoming" ? `<button class="btn small" data-cancel="${b.id}">Cancel</button>` : ""}</td>
          </tr>`
        )
        .join("") || `<tr><td colspan="5" class="empty">No bookings</td></tr>`;
    document.querySelectorAll("[data-cancel]").forEach((btn) => {
      btn.onclick = async () => {
        await API.put(`/bookings/${btn.dataset.cancel}/cancel`);
        showToast("Booking cancelled");
        loadRows(document.getElementById("booking-filter").value);
      };
    });
  };
  loadRows("");
  document.getElementById("booking-filter").onchange = (e) => loadRows(e.target.value);

  document.getElementById("booking-form").onsubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const errEl = document.getElementById("booking-error");
    errEl.textContent = "";
    try {
      await API.post("/bookings", {
        assetId: fd.get("assetId"),
        start: new Date(fd.get("start")).toISOString(),
        end: new Date(fd.get("end")).toISOString(),
      });
      showToast("Booking confirmed");
      renderBooking(document.getElementById("view-root"));
    } catch (err) {
      errEl.textContent = err.message;
    }
  };
}
