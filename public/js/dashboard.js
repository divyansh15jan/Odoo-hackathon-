/**
 * =========================================================
 *  AssetFlow - Dashboard View (Screen 2)
 *  OWNER (commit as): Member 1 - Backend Lead
 * =========================================================
 */
async function renderDashboard(root) {
  const { kpis, overdueReturns, upcomingReturns } = await API.get("/dashboard");

  root.innerHTML = `
    <h1>Dashboard</h1>
    <p class="subtitle">Real-time operational snapshot, ${CURRENT_USER.name} (${CURRENT_USER.role})</p>

    <div class="kpi-grid">
      ${kpiCard(kpis.assetsAvailable, "Assets Available")}
      ${kpiCard(kpis.assetsAllocated, "Assets Allocated")}
      ${kpiCard(kpis.maintenanceToday, "Maintenance Today")}
      ${kpiCard(kpis.activeBookings, "Active Bookings")}
      ${kpiCard(kpis.pendingTransfers, "Pending Transfers")}
      ${kpiCard(kpis.upcomingReturnsCount, "Upcoming Returns")}
    </div>

    <div class="card-row">
      <div class="card">
        <h2 style="margin-top:0;color:#c0392b;">⚠ Overdue Returns</h2>
        ${renderReturnsTable(overdueReturns, true)}
      </div>
      <div class="card">
        <h2 style="margin-top:0;">Upcoming Returns (next 7 days)</h2>
        ${renderReturnsTable(upcomingReturns, false)}
      </div>
    </div>

    <div class="card">
      <h2 style="margin-top:0;">Quick Actions</h2>
      <div class="flex">
        <button class="btn primary" id="qa-register">+ Register Asset</button>
        <button class="btn primary" id="qa-book">+ Book Resource</button>
        <button class="btn primary" id="qa-maint">+ Raise Maintenance Request</button>
      </div>
    </div>
  `;

  document.getElementById("qa-register").onclick = () => navigateTo("assets");
  document.getElementById("qa-book").onclick = () => navigateTo("booking");
  document.getElementById("qa-maint").onclick = () => navigateTo("maintenance");
}

function kpiCard(num, label) {
  return `<div class="kpi-card"><div class="num">${num}</div><div class="label">${label}</div></div>`;
}

function renderReturnsTable(list, overdue) {
  if (!list.length) return `<div class="empty">Nothing here 🎉</div>`;
  return `<table><thead><tr><th>Asset</th><th>Expected Return</th></tr></thead><tbody>
    ${list
      .map(
        (a) =>
          `<tr><td>${a.assetId}</td><td>${fmtDate(a.expectedReturnDate)} ${overdue ? pillHTML("Overdue") : ""}</td></tr>`
      )
      .join("")}
  </tbody></table>`;
}
