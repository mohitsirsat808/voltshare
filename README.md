# ⚡ VoltShare — Peer-to-Peer EV Charger Sharing Network (MERN)

**The problem:** India's EV adoption is exploding, but public charging infrastructure isn't keeping pace. A driver at 4% battery with the nearest public station 12 km away can't make it. Meanwhile, thousands of home chargers sit idle ~22 hours a day — used once a day for personal charging and earning their owners nothing on a ₹40,000+ installation.

**The solution:** VoltShare turns those idle home chargers into a shared neighbourhood network — an "Airbnb for EV chargers". **Drivers** find the nearest available charger on a live map, book a time slot, and pay the host directly (UPI/cash). **Hosts** list their charger, approve requests when it's actually free, and earn money from it.

---

## ✨ Features

### Driver experience
- Register/login as a driver with secure JWT authentication
- **Live map search** (Leaflet + OpenStreetMap) with real distance sorting — "chargers within 15 km, nearest first" via MongoDB geospatial queries
- Filters: connector type (Type 2 / Bharat AC-001 / CCS2 / CHAdeMO), max price, min power, text search, adjustable radius; browser geolocation or city presets
- **Booking flow with conflict prevention** — pick date/time window + energy needed (kWh), see a live cost estimate, and the server rejects any overlapping slot with a clear 409 message
- My Bookings: track requests, cancel, and **rate & review** chargers after completed sessions

### Host experience
- List a charger with a **click-to-pin map picker**, pricing, connector type and amenities
- Pause/resume a listing without deleting it
- Incoming booking requests with one-click **Confirm / Reject / Complete** (driver's phone is revealed only after confirmation)
- **Earnings dashboard**: monthly earnings trend (Recharts), request status breakdown, top-earning chargers — all powered by MongoDB aggregation pipelines
- Protected business rules: a charger with upcoming bookings can't be deleted

### Platform
- Role-based access (driver / host) enforced by middleware on every restricted endpoint
- Centralized error handling — every API error returns a consistent `{ success, message, errors }` shape with per-field validation messages
- Driver dashboard with monthly spend and energy charged
- Fully responsive layout (mobile → desktop), toast notifications, empty states, loading states
- Seed script with realistic demo data (11 chargers around Bengaluru, 6 months of bookings)

---

## 🛠 Technologies

| Layer | Stack |
|---|---|
| Frontend | React 18 + Vite, React Router 6, Axios, Leaflet / react-leaflet, Recharts, custom CSS |
| Backend | Node.js, Express 4, layered architecture (routes → controllers → models) |
| Database | MongoDB with Mongoose ODM (schemas, indexes, `2dsphere`, aggregation pipelines) |
| Auth | JWT (jsonwebtoken) + bcryptjs password hashing, role-based middleware |
| Testing | Jest + Supertest against an in-memory MongoDB (`mongodb-memory-server`) — 33 tests |
| Tooling | Vite dev-server proxy, nodemon, morgan, cross-env |

---

## 🏗 Application architecture

```
voltshare/
├── client/                        # React SPA
│   └── src/
│       ├── api/client.js          # Axios instance: token injection + 401 handling
│       ├── context/               # AuthContext (JWT session), ToastContext
│       ├── components/            # Navbar, BookingModal, ChargerCard, Maps (Leaflet), UI primitives
│       └── pages/                 # Landing, Login, Register, FindChargers, ChargerDetail,
│                                  #   HostDashboard, DriverDashboard, MyChargers, ChargerForm,
│                                  #   HostBookings, DriverBookings
└── server/
    ├── src/
    │   ├── server.js              # entry: connects DB, starts HTTP server, graceful shutdown
    │   ├── app.js                 # Express app (CORS, JSON body limit, routes, error handler)
    │   ├── config/                # env validation + MongoDB connection
    │   ├── models/                # User, Charger (2dsphere geo index), Booking (status machine)
    │   ├── controllers/           # auth / chargers (incl. $geoNear search) / bookings / stats
    │   ├── routes/                # REST route definitions + auth middleware wiring
    │   ├── middleware/            # protect (JWT), authorize (roles), notFound, central errorHandler
    │   ├── utils/                 # ApiError, asyncHandler, validators, token signing
    │   └── seed/seed.js           # demo data loader (npm run seed)
    └── tests/                     # Jest + Supertest suites (auth, chargers, bookings)
```

**API surface**

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | `/api/auth/register` | public | create driver/host account |
| POST | `/api/auth/login` | public | login, returns JWT |
| GET | `/api/auth/me` | auth | current user |
| GET | `/api/chargers` | public | browse + geo search (`?lat&lng&radiusKm`) + filters + pagination |
| GET | `/api/chargers/:id` | public | charger details + reviews |
| POST/PUT/DELETE | `/api/chargers(/:id)` | host | manage listings (owner-checked) |
| PATCH | `/api/chargers/:id/availability` | host | pause/resume listing |
| GET | `/api/chargers/mine` | host | own listings |
| POST | `/api/bookings` | auth | request a slot (conflict-checked, cost computed server-side) |
| GET | `/api/bookings/driver` · `/host` | auth | bookings per side |
| PATCH | `/api/bookings/:id/status` | role-based | confirm / reject / cancel / complete (state machine) |
| PATCH | `/api/bookings/:id/review` | driver | rate + review a completed session |
| GET | `/api/stats/host` · `/driver` · `/platform` | mixed | aggregation dashboards |

**Booking state machine:** `pending → confirmed → completed` (host actions), `pending/confirmed → cancelled` (driver or host), `pending → rejected` (host). Illegal transitions are rejected with 409.

**Conflict prevention:** bookings are stored per charger + date with `startTime`/`endTime`. Before creating one, the server loads all active bookings for that charger/date and rejects any overlapping interval (`newStart < existingEnd && existingStart < newEnd`). Back-to-back slots are allowed.

---

## 📸 Screenshots

![VoltShare demo walkthrough](docs/screenshots/demo.gif)
*Quick walkthrough (~15 s): landing → login → map search → charger detail → booking modal → driver dashboard → host dashboard → booking requests.*

| | |
|---|---|
| ![Landing](docs/screenshots/01-landing.png) | ![Driver dashboard](docs/screenshots/02-driver-dashboard.png) |
| **Landing page with live platform stats** | **Driver dashboard — spend chart & stats** |
| ![Find chargers](docs/screenshots/03-find-chargers.png) | ![Booking modal](docs/screenshots/04-booking-modal.png) |
| **Geo-sorted map search** | **Booking modal with live cost estimate** |
| ![Host dashboard](docs/screenshots/05-host-dashboard.png) | ![Host bookings](docs/screenshots/06-host-bookings.png) |
| **Host earnings dashboard** | **Confirming booking requests** |
| ![Charger detail](docs/screenshots/07-charger-detail.png) | ![Mobile](docs/screenshots/08-mobile-find.png) |
| **Charger detail & reviews** | **Responsive mobile layout** |

---

## 🚀 Setup and installation

### Prerequisites
- **Node.js 18+** ([nodejs.org](https://nodejs.org)) — that's all. **No MongoDB and no `.env` setup required to try it.**

### Zero-config quick start (2 commands)

```bash
# 1. Clone / extract the project and install everything (server + client)
cd voltshare
npm run install:all

# 2. Start BOTH backend and frontend in one terminal
npm run dev                 # API → http://localhost:5000 · client → http://localhost:5173
```

On first start the backend:
1. creates `server/.env` automatically with working defaults,
2. starts a **temporary in-memory MongoDB** (no database installation needed — the first start may download its binaries, ~1 minute),
3. **auto-seeds demo data** (2 demo accounts + 11 chargers + sample bookings).

> ⚠️ In-memory mode keeps data **only while the server runs** — restarting resets it.
> For persistent data, add a real MongoDB (next section).

### Optional: persistent data with MongoDB

Edit `server/.env` (auto-created on first run, or copy from `server/.env.example`):

```bash
MONGO_URI=mongodb+srv://<user>:<pass>@<cluster>/voltshare   # Atlas (free tier is fine)
# or
MONGO_URI=mongodb://127.0.0.1:27017/voltshare               # local MongoDB
```

The server auto-seeds the demo data on first boot with an empty database.
Using **Atlas**: create a free cluster → Database Access (add user) → Network Access (allow your IP, or `0.0.0.0/0` for testing) → copy the connection string.

Manual seeding is still available: `npm run seed` (add `-- --fresh` to wipe and rebuild).

> Prefer separate terminals? Run `npm run dev` inside `server/` and, in a second
> terminal, `npm run dev` inside `client/` — same result.

**Both processes must stay running.** The React app proxies `/api` calls to the
Express server on port 5000; if only the client is running you'll see
`[vite] http proxy error ... ECONNREFUSED` in the terminal and
"Cannot reach the VoltShare API…" in the UI (see Troubleshooting below).

### Demo accounts (auto-seeded)

| Role | Email | Password |
|---|---|---|
| 🚗 Driver | `driver@voltshare.in` | `driver123` |
| 🔌 Host | `host@voltshare.in` | `host1234` |

### 🩺 `npm run doctor` — when something doesn't start

Checks Node version, dependencies, `server/.env`, database reachability
(or in-memory mode) and whether port 5000 is free — then tells you what to do.
Run it from the project root and read the ✅/❌ output.

### 🛠 Troubleshooting

**Symptom: `[vite] http proxy error ... AggregateError [ECONNREFUSED]` in the Vite terminal, and "Cannot reach the VoltShare API" in the browser.**
The Express backend on port 5000 is not running — Vite forwards `/api/*` calls to it and reports the refused connection as a proxy error/500. Fix:
1. Look at the **server terminal** (labelled `[server]` when using root `npm run dev`) — that's where the real error is.
2. Run `npm run doctor` and follow its ❌ hints.
3. Confirm the backend is up: open <http://localhost:5000/api/stats/platform> in the browser — it should return JSON like `{"success":true,...}`. Then reload the client.

**Symptom: `MongoDB connection failed: ...` (only when MONGO_URI is set).**
Check the connection string format (`mongodb+srv://user:pass@cluster.net/voltshare`), URL-encode special characters in the password, and allowlist your IP (Atlas → Network Access). Or empty `MONGO_URI` in `server/.env` to fall back to zero-config in-memory mode.

**Symptom: `Error: listen EADDRINUSE: port 5000 already in use`.**
Something else owns port 5000. Set `PORT=5001` in `server/.env` **and** change the proxy target in `client/vite.config.js` to `http://localhost:5001`, then restart both.

**Symptom: `node:internal/modules/cjs/loader ... MODULE_NOT_FOUND` or `'nodemon' is not recognized`.**
Dependencies aren't installed in that folder — run `npm install` there (or `npm run install:all` at the root).

**Node version errors** (e.g. unsupported engines): use Node.js 18 or newer (`node -v`).

---

## 🧪 Testing

```bash
cd server
npm test                    # 33 tests across auth, chargers, bookings
```

Coverage highlights — all verified against an isolated in-memory MongoDB per run:
- **Auth**: registration validation (per-field errors), duplicate email → 409, wrong password → 401, JWT `me` endpoint, missing/invalid tokens
- **Chargers**: host-only creation (403 for drivers/anonymous), field validation, city/connector filters, **geo search ordering by real distance + radius cut-off**, owner-only edit/delete, availability toggle, deletion guard
- **Bookings**: server-computed cost, past/backwards slot validation, **overlapping slot → 409 / back-to-back allowed**, booking own charger blocked, full lifecycle `pending → confirmed → completed`, role permission checks, invalid transitions, post-completion review with rating aggregate update, host/driver stats aggregations

Manual verification performed during development: registered from the browser UI, created a booking from the search page, confirmed it as the host, and watched dashboards update — API responses validated with `curl` at each step.

---

## 🤖 AI development experience (Code0)

The Code0 VS Code extension was used throughout development as the AI pair-programmer: understanding generated code, drafting components/APIs, wiring database logic, debugging failures and generating tests. Below are 5 specific activities — what Code0 did, what was independently verified, and the outcome.

**1. Project scaffolding & layered architecture**
- *Code0 helped:* generate the Express project skeleton — config/env validation, `routes → controllers → models` layering, centralized error handler and the async-handler wrapper — consistent with the MERN structure it suggested after reviewing the requirements.
- *Independently verified:* traced every route from `app.js` down to its controller; confirmed the error middleware converts Mongoose validation/cast/duplicate-key errors into the standard JSON shape by firing bad requests with curl.
- *Outcome:* a clean, maintainable API where any new endpoint follows one consistent pattern.

**2. Geospatial "chargers near me" search**
- *Code0 helped:* design the Charger geo schema (`2dsphere` index, GeoJSON `[lng, lat]` ordering) and draft the `$geoNear` aggregation with `distanceField` + `$facet` pagination.
- *Independently verified:* the classic `[lat, lng]` vs `[lng, lat]` ordering bug by seeding two chargers ~11 km apart and calling `GET /api/chargers?lat=…&lng=…&radiusKm=…` — nearest-first order and distance values were asserted in an automated test; also confirmed the 5 km radius filters out the far charger.
- *Outcome:* real "893 m away" results in the UI instead of a naive listing.

**3. Booking slot-conflict logic + state machine**
- *Code0 helped:* draft the interval-overlap predicate (`startA < endB && startB < endA`), the transition map, and explain why conflict checks must run in a query against active statuses only.
- *Independently verified:* wrote tests that prove an overlapping request gets 409 while a back-to-back request succeeds; proved `complete` before `confirm` is rejected; confirmed the host-only permission on confirm/complete.
- *Outcome:* double-booking is impossible, and every illegal status move is caught server-side.

**4. Debugging two frontend crashes with Code0**
- *Code0 helped:* interpret two runtime failures from the browser console: (a) Leaflet markers crashing with `Cannot read properties of undefined (reading 'createIcon')` — caused by passing `icon={undefined}` to `<Marker>`, which clobbers Leaflet's default icon; (b) the map collapsing to 2 px because a later CSS rule (`.leaflet-wrap { height: 100% }`) overrode the earlier `.find-map { height: 340px }`.
- *Independently verified:* inspected the installed `react-leaflet/lib/Marker.js` and `leaflet-src.js` source to confirm the root causes, then re-rendered the page and checked `.find-map` `offsetHeight === 340` and 9 markers present with zero console errors.
- *Outcome:* working map tiles with pins on both search and detail pages.

**5. Test suite & seed data generation**
- *Code0 helped:* generate the Jest + Supertest harness (per-file in-memory Mongo, collection wipe between tests), the 33 test cases, and the seed script covering 6 months of bookings so dashboards/charts render meaningfully.
- *Independently verified:* ran `npm test` (33/33 passing), fixed two issues Code0's output missed — the seed was writing `{lat, lng}` where the model expects GeoJSON coordinates, and charger rating aggregates were never recomputed after seeding — then re-ran everything green and confirmed stars appear in search results.
- *Outcome:* a repeatable one-command demo (`npm run seed`) and a regression-proof API test suite.

---

## 🧭 Known limitations

- **No in-app payment gateway** — payment is "direct to host" (UPI/cash) by design for the MVP; `estimatedCost` is an estimate based on requested kWh, not metered energy.
- **Sessions can't cross midnight** (single-date `HH:mm` windows; max 8 h). Hosts have no weekly availability schedule yet.
- **No IoT integration** — the charger isn't remotely switched on/off; trust is handled by ratings and host approval.
- **No image uploads** for listings; amenities are selected from a fixed set.
- The production bundle (~870 kB) isn't code-split yet; lazy-loaded routes would improve first load.
- Notifications are in-app only (no email/SMS on booking events).

## 🔮 Roadmap ideas
UPI payment capture via payment gateway · smart-lock / OCPP integration for remote start-stop · dynamic pricing for peak hours · 2W/3W support · host KYC & charger verification badges · city-wise demand heatmaps for hosts deciding where to install.

---

## 📄 License

MIT — built as a full-stack development demonstration.
