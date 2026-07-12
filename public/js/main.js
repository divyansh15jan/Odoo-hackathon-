/**
 * =========================================================
 *  AssetFlow - App Bootstrap & View Router
 *  OWNER (commit as): Member 4 - Audit, Reports & Notifications
 * =========================================================
 */
const VIEWS = {
  dashboard: renderDashboard,
  orgsetup: renderOrgSetup,
  assets: renderAssets,
  allocation: renderAllocation,
  booking: renderBooking,
  maintenance: renderMaintenance,
  audit: renderAudit,
  reports: renderReports,
  notifications: renderNotifications,
};

async function navigateTo(view) {
  document.querySelectorAll(".nav-btn").forEach((b) => b.classList.toggle("active", b.dataset.view === view));
  const root = document.getElementById("view-root");
  root.innerHTML = `<div class="empty">Loading…</div>`;
  try {
    await VIEWS[view](root);
  } catch (err) {
    root.innerHTML = `<div class="card error">Failed to load: ${err.message}</div>`;
  }
}

document.addEventListener("DOMContentLoaded", async () => {
  initAuthScreen();
  document.querySelectorAll(".nav-btn").forEach((btn) => {
    btn.addEventListener("click", () => navigateTo(btn.dataset.view));
  });

  const loggedIn = await tryAutoLogin();
  if (loggedIn) enterApp();
});
