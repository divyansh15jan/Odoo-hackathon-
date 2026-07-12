/**
 * =========================================================
 *  AssetFlow - Notifications, Activity Log & Reports
 *  (Screens 9, 10)
 *  OWNER (commit as): Member 4 - Audit, Reports & Notifications
 * =========================================================
 */
async function renderNotifications(root) {
  const [{ notifications }, { log }] = await Promise.all([API.get("/notifications"), API.get("/activity-log")]);
  root.innerHTML = `
    <h1>Notifications & Activity Logs</h1>
    <p class="subtitle">Stay informed without digging for updates</p>

    <div class="card-row">
      <div class="card">
        <h2 style="margin-top:0;">Your Notifications</h2>
        ${
          notifications.length === 0
            ? `<div class="empty">No notifications</div>`
            : `<table><thead><tr><th>Type</th><th>Message</th><th>When</th></tr></thead><tbody>
              ${notifications
                .map((n) => `<tr style="${n.read ? "" : "font-weight:600;"}"><td>${pillHTML(n.type)}</td><td>${n.message}</td><td>${fmtDate(n.createdAt)}</td></tr>`)
                .join("")}
            </tbody></table>`
        }
      </div>
      <div class="card">
        <h2 style="margin-top:0;">Activity Log</h2>
        <table><thead><tr><th>Action</th><th>Target</th><th>When</th></tr></thead><tbody>
          ${log
            .slice(0, 50)
            .map((l) => `<tr><td>${l.action}</td><td>${l.target || "—"}</td><td>${fmtDate(l.timestamp)}</td></tr>`)
            .join("") || `<tr><td colspan="3" class="empty">No activity yet</td></tr>`}
        </tbody></table>
      </div>
    </div>
  `;
}

async function renderReports(root) {
  const data = await API.get("/reports/summary");
  root.innerHTML = `
    <h1>Reports & Analytics</h1>
    <p class="subtitle">Actionable operational insight</p>

    <div class="card-row">
      <div class="card">
        <h2 style="margin-top:0;">Asset Utilization</h2>
        <table><thead><tr><th>Tag</th><th>Name</th><th>Allocations</th><th>Bookings</th><th>Status</th></tr></thead><tbody>
          ${data.utilization
            .map((u) => `<tr><td>${u.tag}</td><td>${u.name}</td><td>${u.allocationCount}</td><td>${u.bookingCount}</td><td>${pillHTML(u.status)}</td></tr>`)
            .join("") || `<tr><td colspan="5" class="empty">No assets yet</td></tr>`}
        </tbody></table>
      </div>
      <div class="card">
        <h2 style="margin-top:0;">Maintenance Frequency by Category</h2>
        ${
          Object.keys(data.maintenanceByCategory).length
            ? `<table><thead><tr><th>Category</th><th>Requests</th></tr></thead><tbody>
              ${Object.entries(data.maintenanceByCategory).map(([k, v]) => `<tr><td>${k}</td><td>${v}</td></tr>`).join("")}
            </tbody></table>`
            : `<div class="empty">No maintenance history yet</div>`
        }
      </div>
    </div>

    <div class="card-row">
      <div class="card">
        <h2 style="margin-top:0;">Department-wise Allocation</h2>
        ${
          Object.keys(data.deptSummary).length
            ? `<table><thead><tr><th>Department</th><th>Active Allocations</th></tr></thead><tbody>
              ${Object.entries(data.deptSummary).map(([k, v]) => `<tr><td>${k}</td><td>${v}</td></tr>`).join("")}
            </tbody></table>`
            : `<div class="empty">No department allocations yet</div>`
        }
      </div>
      <div class="card">
        <h2 style="margin-top:0;">Assets Nearing Retirement</h2>
        ${
          data.nearingRetirement.length
            ? `<table><thead><tr><th>Tag</th><th>Name</th></tr></thead><tbody>
              ${data.nearingRetirement.map((a) => `<tr><td>${a.tag}</td><td>${a.name}</td></tr>`).join("")}
            </tbody></table>`
            : `<div class="empty">No flagged assets</div>`
        }
      </div>
    </div>

    <div class="card">
      <h2 style="margin-top:0;">Resource Booking Heatmap (by hour of day)</h2>
      <div class="flex" style="align-items:flex-end;height:100px;gap:3px;">
        ${data.heatmap
          .map((v, h) => {
            const max = Math.max(1, ...data.heatmap);
            const height = Math.max(4, (v / max) * 90);
            return `<div title="${h}:00 — ${v} bookings" style="width:100%;height:${height}px;background:#1f8a70;border-radius:2px 2px 0 0;"></div>`;
          })
          .join("")}
      </div>
      <div class="flex between muted small"><span>12am</span><span>12pm</span><span>11pm</span></div>
    </div>

    <div class="form-actions">
      <button class="btn primary" id="export-btn">Export as CSV</button>
    </div>
  `;

  document.getElementById("export-btn").onclick = () => {
    const rows = [["Tag", "Name", "Allocations", "Bookings", "Status"]];
    data.utilization.forEach((u) => rows.push([u.tag, u.name, u.allocationCount, u.bookingCount, u.status]));
    const csv = rows.map((r) => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "assetflow_report.csv";
    a.click();
  };
}
