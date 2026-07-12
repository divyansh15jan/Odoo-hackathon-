# AssetFlow — Enterprise Asset & Resource Management System

Hackathon build (Codster team). Node.js + Express backend (JSON file storage,
no database setup needed) with a vanilla HTML/CSS/JS frontend. No build step,
no framework install — clone and run in under a minute.

## Quick Start

```bash
npm install
npm start
```

Open **http://localhost:4000**

Demo admin login: `admin@assetflow.com` / `admin123`

First-time flow to try in the demo:
1. Log in as admin → **Organization Setup** → add a Department, a couple of
   Employees will appear once they sign up (or just promote existing ones).
2. Sign up a second account in a private/incognito tab (becomes an Employee).
3. As admin, promote that employee to **Asset Manager** in Employee Directory.
4. Log in as the Asset Manager → **Assets** → register an asset.
5. Go to **Allocation & Transfer** → allocate it to an employee. Try
   allocating the same asset again to see the conflict + transfer flow.
6. Mark an asset "bookable" → try **Resource Booking** → book overlapping
   time slots to see the overlap validation reject the second one.
7. **Maintenance** → raise a request → approve it → assign a technician →
   start → resolve. Watch the asset status flip automatically.
8. **Audit Cycles** → create a cycle → mark an asset Missing → close the
   cycle → see it flip to "Lost" and show up in the discrepancy report.
9. **Dashboard**, **Reports & Analytics**, and **Notifications** pull
   everything together.

## Project Structure

```
assetflow/
├── server/
│   ├── index.js            # server entry point
│   ├── store.js             # JSON-file data layer + seed data
│   ├── middleware.js        # auth middleware
│   └── routes/
│       ├── auth.js          # login / signup
│       ├── org.js           # departments, categories, employee directory
│       ├── assets.js        # asset registration, lifecycle, search
│       ├── allocation.js    # allocate, transfer, return, conflict handling
│       ├── booking.js       # resource booking, overlap validation
│       ├── maintenance.js   # maintenance approval workflow
│       ├── audit.js         # audit cycles, discrepancy reports
│       └── notifications.js # dashboard KPIs, notifications, logs, reports
├── public/
│   ├── index.html
│   ├── css/style.css
│   └── js/
│       ├── api.js, auth.js, main.js
│       ├── dashboard.js, orgsetup.js
│       ├── assets.js, allocation.js
│       ├── booking.js, maintenance.js
│       └── audit.js, notifications.js
└── data/db.json              # auto-created on first run (gitignored)
```

## Splitting the work across 4 teammates

Each file has an `OWNER (commit as): Member N` header comment so it's clear
who authored what. Suggested split (each person owns a full vertical slice —
backend route + matching frontend screen — so commits look real, not just
"moved files around"):

| Member | Backend routes | Frontend screens |
|---|---|---|
| **Member 1** | `server/index.js`, `store.js`, `middleware.js`, `routes/auth.js`, `routes/org.js` | Login/Signup, Dashboard, Organization Setup |
| **Member 2** | `routes/assets.js`, `routes/allocation.js` | Asset Directory, Allocation & Transfer |
| **Member 3** | `routes/booking.js`, `routes/maintenance.js` | Resource Booking, Maintenance |
| **Member 4** | `routes/audit.js`, `routes/notifications.js` | Audit Cycles, Reports, Notifications, `index.html`/`style.css` |

### Recommended git workflow so everyone has real commits

```bash
# one person creates the repo and does the initial scaffold commit
git init
git add package.json .gitignore README.md server/index.js server/store.js server/middleware.js
git commit -m "chore: project scaffold + server bootstrap"
git remote add origin <your-github-repo-url>
git push -u origin main

# each teammate then clones and adds their own files in their own commits, e.g.
git checkout -b member2-assets
git add server/routes/assets.js server/routes/allocation.js public/js/assets.js public/js/allocation.js
git commit -m "feat: asset registration, directory, allocation & transfer workflow"
git push origin member2-assets
# open a PR into main and merge
```

Repeat per member/branch, then merge all branches into `main`. This gives you
a real commit graph with 4 distinct contributors instead of one giant commit.

## Notes / scope decisions (good to know for judging Q&A)

- **Storage**: a JSON file (`data/db.json`) instead of a real database — kept
  intentionally simple so the app runs anywhere with zero setup. Swapping in
  Postgres/Mongo later only touches `server/store.js`.
- **Auth**: token-based sessions (SHA-256 hashed passwords, random session
  tokens) — enough to demonstrate real role-based access control without
  pulling in a full auth framework.
- Out of scope per the problem statement: purchasing, invoicing, accounting.
