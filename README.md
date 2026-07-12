AssetFlow — Enterprise Asset & Resource Management System

AssetFlow is a full‑stack asset and resource management app: register assets,
allocate/transfer them, book shared resources, run maintenance workflows,
audit cycles, and view reports — all behind role‑based access control.

The system is split into two services:

ServiceFolderRoleFrontend + business APIassetflow/Vanilla HTML/CSS/JS UI, served by an Express server. Owns assets, allocations, bookings, maintenance, audits, reports. Stores data in a local JSON file (no DB setup).Auth microserviceassetflow_auth/Django + Django REST Framework, owns user accounts, passwords, roles, and issues JWTs (SimpleJWT).

Browser ──/api/*──> Express (:4000) ──proxies auth/employees──> Django (:8000)
                        │
                        └─ verifies JWTs locally for every other route


1. Tech Stack

Frontend (assetflow/public)


Plain HTML/CSS/JavaScript — no framework, no build step, no bundler.
One index.html shell with a sidebar nav; each page is a JS module that
renders into a shared #view-root div (a tiny hand‑rolled SPA router in main.js).
Font Awesome 6 (icons) and Google Fonts – Plus Jakarta Sans, loaded via CDN <link> tags.
public/js/api.js — a small fetch wrapper that attaches the JWT (Authorization: Bearer <token>) to every request and throws on non‑2xx responses.


Backend — business logic (assetflow/server)


Node.js + Express 4 — REST API under /api/*.
Storage: a single JSON file, data/db.json, read/written by server/store.js (auto‑created on first run, seeded with demo data by npm run seed). No database installation required.
jsonwebtoken — verifies JWTs issued by Django locally (shared secret), so most requests don't hit Django at all.
axios — used by server/djangoClient.js to proxy specific calls (login, signup, employee directory, role changes) to Django.
dotenv, cors — config and cross‑origin support.


Backend — auth microservice (assetflow_auth)


Django 5 + Django REST Framework — owns the User model, password hashing, and role field.
djangorestframework-simplejwt — issues access/refresh JWTs on login/signup.
django-cors-headers — allows the Express app's origin to call the API.
SQLite (db.sqlite3) — zero‑setup relational store for users only. Swappable for Postgres in settings.py.


How the two services talk


Django issues JWTs containing id / name / role / departmentId / status.
Express verifies the JWT signature locally using a shared JWT_SECRET (no network round‑trip per request) and trusts the claims inside.
Anything only Django knows about (creating a user, listing employees, promoting a role) is proxied straight through by Express.
The frontend never talks to Django directly — it only ever calls /api/... on Express.



2. Project Structure

assetflow/                     Node/Express app + frontend
├── server/
│   ├── index.js                server entry point
│   ├── store.js                 JSON-file data layer (assets, allocations, bookings, etc.)
│   ├── middleware.js            verifies Django-issued JWTs locally
│   ├── djangoClient.js          shared HTTP client for calling Django
│   ├── userDirectory.js         cached userId → display name lookups via Django
│   ├── seedData.js / seedIndia.js  demo data generators
│   └── routes/
│       ├── auth.js              login / signup — proxies to Django
│       ├── org.js               departments & categories (local) + employee directory (proxied)
│       ├── assets.js            asset registration, lifecycle, search, history
│       ├── allocation.js        allocate, return, transfer, conflict handling
│       ├── booking.js           resource booking + overlap validation
│       ├── maintenance.js       maintenance approval workflow
│       ├── audit.js             audit cycles, discrepancy handling
│       └── notifications.js     dashboard KPIs, notifications, activity log, reports
├── public/
│   ├── index.html               single-page shell (auth screen + app shell)
│   ├── css/style.css
│   └── js/
│       ├── api.js, auth.js, main.js        core / router
│       ├── dashboard.js, orgsetup.js
│       ├── assets.js, allocation.js
│       ├── booking.js, maintenance.js
│       └── audit.js, notifications.js
└── data/db.json                 auto-created on first run (business data only)

assetflow_auth/                Django auth microservice
├── accounts/
│   ├── models.py                custom User model (email login, role, departmentId)
│   ├── views.py                 signup / login / logout / me / forgot-password / employees
│   ├── serializers.py
│   ├── urls.py
│   └── management/commands/     seed_demo_data command
├── assetflow_auth/              Django project (settings, urls, wsgi/asgi)
├── seed_everything.py
└── db.sqlite3                    user accounts only


3. Setup & Running It

You need Python 3.10+ and Node.js 18+. Both services run side by side.

3.1 Django auth service (port 8000)

bashcd assetflow_auth
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate
pip install -r requirements.txt

cp .env.example .env
# Edit .env:
#   DJANGO_SECRET_KEY  -> any random string
#   JWT_SECRET          -> any random string (reuse the SAME value in assetflow/.env)

python manage.py migrate
python manage.py seed_demo_data     # creates the demo employee roster + admin account
python manage.py runserver 0.0.0.0:8000

3.2 Express + frontend (port 4000)

Open a second terminal:

bashcd assetflow
npm install

cp .env.example .env
# Edit .env:
#   JWT_SECRET       -> MUST match assetflow_auth/.env exactly
#   DJANGO_AUTH_URL   -> http://localhost:8000/api/auth (default)

npm run seed     # (optional, resets business data to the demo dataset)
npm start

⚠️ The #1 way this breaks: a mismatched JWT_SECRET between the two .env
files. If Express rejects every login with "Session invalid or expired," check that first.

3.3 Open the app

Go to http://localhost:4000 and log in with:

RoleEmailPasswordAdminadmin@assetflow.inadmin123Asset Managerpriya.sharma@assetflow.inpassword123Department Headarjun.nair@assetflow.inpassword123Employeeaditi.verma@assetflow.inpassword123


4. Roles & Permissions

Roles are assigned by an Admin only, from the Employee Directory (Organization Setup page). New sign‑ups always start as Employee.

RoleCan doEmployeeView dashboard, browse/search assets, hold allocations, book resources, raise maintenance requests, view own notifications.Department HeadEverything an Employee can, plus department‑level visibility on allocations.Asset ManagerRegister/manage assets, allocate/transfer/return assets, approve & run maintenance, create & close audit cycles.AdminEverything above, plus Organization Setup (departments, categories, employee roles) — the only role that can promote/demote other users.


5. Pages — What They Do & How to Use Them

Login / Sign Up


Login tab: email + password → returns a JWT stored in localStorage, then loads the Dashboard.
Sign Up tab: creates a new account, always as Employee. Roles are upgraded later by an Admin.
Forgot password: demo‑mode only — it returns a temporary password directly on screen instead of emailing it.


Dashboard (Dashboard)

The operational home screen. Shows:


KPI tiles: Assets Available, Assets Allocated, Maintenance Today, Active Bookings, Pending Transfers, Upcoming Returns.
Overdue Returns and Upcoming Returns (next 7 days) tables.
Quick Actions: shortcuts to Register Asset, Book Resource, Raise Maintenance Request.


Organization Setup (Admin only)

Three tabs, this is master data everything else depends on:


Departments — add a department (optionally nested under a parent), deactivate one. New departments are usable immediately in allocations, categories, and audits.
Asset Categories — add a category with optional custom fields (comma‑separated, e.g. "Warranty Period, Insurance"). Categories drive the dropdown when registering an asset.
Employee Directory — lists every employee with a role dropdown. This is the only place roles get changed (Employee → Department Head → Asset Manager → Admin).


How to use it: as Admin, add a department first, then a category, then check the Employee Directory to promote a colleague to Asset Manager so they can register assets.

Assets (Asset Registration & Directory)


Register New Asset form: name, category, serial number, acquisition date/cost, condition, location, and a "Shared / Bookable" checkbox (marks it eligible for Resource Booking). On submit, an asset tag is auto‑generated.
Search Assets: live filter by tag, serial number, or name as you type.
History button on any row opens a popup with the asset's full status history, allocation history, and maintenance history.


Allocation & Transfer


Allocate an Asset: pick an asset, choose whether to allocate to an Employee or a Department, pick the holder, set an expected return date.
If the asset is already allocated, the form shows a conflict message and tells you to use Transfer instead of allocating again.
Each active allocation row has:

Return — closes the allocation; you're prompted for condition check‑in notes.
Transfer — request moving the asset to a different employee (enter their ID from the list shown); goes into a pending transfer state awaiting approval.





How to use it: register an asset on the Assets page first, then allocate it here. Try allocating the same asset twice to see the conflict flow.

Resource Booking


Lists only assets marked bookable. If none exist, it tells you to go mark one on the Assets page.
New Booking: choose a resource and a start/end date‑time. Overlapping bookings on the same resource are rejected with an inline error.
Filter by Resource dropdown to see just that resource's bookings.
Cancel button available on any upcoming booking.


How to use it: mark an asset "Shared / Bookable" when registering it, then book overlapping time slots here to see the overlap check reject the second one.

Maintenance


Raise Maintenance Request: pick an asset, set a priority (Low/Medium/High/Critical), describe the issue.
Requests move through a fixed workflow, visible in the Actions column (only Admin/Asset Manager see these buttons):
Pending → Approved (or Rejected) → Technician Assigned → In Progress → Resolved

Approve / Reject a pending request.
Assign Technician (enter a name) once approved.
Start Work, then Mark Resolved.



The linked asset's status updates automatically as the request moves through the workflow.


Audit Cycles (Admin / Asset Manager create; everyone views)


Create Audit Cycle: name the scope (e.g. "Q3 IT Equipment Audit"), optionally restrict to one department, set start/end dates, and pick one or more auditors.
Each open cycle lists its assets with Verified / Missing / Damaged buttons — marking Missing or Damaged prompts for notes.
Close Cycle locks it and automatically updates asset statuses based on discrepancies (e.g. an unresolved "Missing" flips the asset to "Lost").


How to use it: create a cycle, mark one asset Missing, close the cycle, then check Reports for the discrepancy.

Reports & Analytics

Read‑only dashboards pulling everything together:


Asset Utilization — allocation/booking counts and current status per asset.
Maintenance Frequency by Category.
Department‑wise Allocation counts.
Assets Nearing Retirement.
Resource Booking Heatmap by hour of day.
Export as CSV button downloads the utilization table.


Notifications & Activity Logs


Your Notifications — system messages relevant to you (unread ones are bold).
Activity Log — the most recent 50 actions taken across the system (who did what, when), for traceability.



6. Key API Endpoints (Express, /api/*)

AreaEndpointsAuth (proxied to Django)POST /auth/signup, POST /auth/login, POST /auth/logout, GET /auth/me, POST /auth/forgot-passwordOrgGET/POST /org/departments, DELETE /org/departments/:id, GET/POST /org/categories, GET /org/employees, PUT /org/employees/:id/roleAssetsGET/POST /assets, GET /assets/:id/historyAllocationGET/POST /allocations, POST /allocations/:id/return, POST /allocations/transfer-requestBookingGET/POST /bookings, PUT /bookings/:id/cancelMaintenanceGET/POST /maintenance, PUT /maintenance/:id/decision, PUT /maintenance/:id/assign-technician, PUT /maintenance/:id/start, PUT /maintenance/:id/resolveAuditGET/POST /audits, PUT /audits/:id/items/:assetId, PUT /audits/:id/closeInsightsGET /dashboard, GET /reports/summary, GET /notifications, GET /activity-log

All routes except /auth/signup, /auth/login, and /auth/forgot-password require a Bearer JWT.


7. Known Trade‑offs (by design, not bugs)


Storage is a JSON file (data/db.json) instead of a real database — zero setup, runs anywhere. Swapping in Postgres/Mongo later only touches server/store.js.
Logout doesn't revoke the token server‑side — JWTs are stateless and verified locally for speed; "logout" just deletes the token client‑side.
Employee Directory has up to 30s staleness (in‑memory cache in userDirectory.js) to avoid hammering Django on every request.
Forgot‑password is demo‑mode: it returns the temp password in the API response instead of emailing it.
Out of scope: purchasing, invoicing, accounting.


8. Suggested Next Steps


Swap SQLite for Postgres in assetflow_auth/assetflow_auth/settings.py → DATABASES.
Wire up /api/auth/token/refresh in public/js/api.js before the access token expires (Django already returns a refresh token; Express currently drops it).
Run assetflow_auth behind a real WSGI/ASGI server + reverse proxy instead of runserver in production.
