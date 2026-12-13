# SKYWAY: Distributed Full-Stack Air Travel Booking System
**Assessment 2 — Full-Stack Project Report**

- **Student Name:** M. Arsalan  
- **Student ID:** 70209131  
- **GitHub Classroom Repository:** `[TODO: PASTE YOUR GITHUB CLASSROOM LINK HERE]`  
- **Demonstration Video (YouTube, Unlisted):** `[TODO: PASTE YOUR YOUTUBE LINK HERE]`  

---

## 1. Requirements (~380 words)

SKYWAY is a distributed air travel booking and airline operations web application designed for two primary user groups: **Travellers (Customers)** and **Airline Operations Staff (Administrators)**.

Existing low-cost airline portals frequently suffer from fragmented booking flows, hidden taxes revealed only at checkout, stale seat availability that causes booking failures under concurrent demand, and slow email-based support when flights are delayed. SKYWAY addresses these limitations by presenting full itemized fares up front, synchronising live seat holds across concurrent clients via WebSockets, consolidating self-service trip management in a single account dashboard, and connecting passengers directly to operations staff through real-time support chat.

Functionality was planned per user role and prioritised using the **MoSCoW** framework to ensure core architectural requirements were delivered before secondary enhancements:

- **Must Have (P0):** User registration and login with secure password hashing and JWT sessions; flight search with filtering (stops, airline, fare ceiling, departure window) and sorting; end-to-end CRUD across core entities (`Flights`, `Bookings`, `Destinations`, and `Users`); real-time multi-client WebSocket synchronisation for seat holds and flight status broadcasts; Role-Based Access Control (RBAC) isolating the Staff Operations Portal (`/admin`); and a containerised distributed deployment.
- **Should Have (P1):** Interactive aircraft cabin seat map with extra-legroom pricing; online check-in and booking modification (seat swaps, contact updates, special requests); atomic seat release on cancellation; promo code engine (`SKYWAY10`, `STUDENT15`, `WELCOME50`); and persistent Customer ↔ Staff live support chat backed by MongoDB.
- **Could Have (P2):** Traveller flight reviews with automatic rating aggregation (`Reviews` CRUD), printable e-ticket boarding pass layout, and live online presence telemetry.
- **Won't Have (This Release):** Live third-party payment gateway settlement (replaced by a clearly labelled sandbox checkout) and real-time GDS airline inventory feeds.

Detailed acceptance criteria and the manual system test matrix are provided in Appendix A (`docs/TEST_PLAN.md`), alongside UI screenshots (`[TODO: INSERT SCREENSHOTS OF HOME, LIVE SEAT MAP, DASHBOARD & ADMIN PORTAL]`).

---

## 2. Design (~480 words)

SKYWAY follows a **distributed three-tier client–server architecture** deployed as three communicating Docker containers (`client`, `server`, `mongo`) over a bridge network (see UML Component Diagram in `docs/UML_DIAGRAMS.md`). A modular monolithic backend was chosen over microservices: it cleanly separates domain concerns into controllers, models, middleware, and sockets without introducing distributed transaction overhead across seat-booking operations, while remaining independently deployable from the Nginx-hosted React SPA and the MongoDB database container.

### Component Interaction & Data Structures
The React 19 frontend communicates exclusively with the Node.js/Express application tier through RESTful JSON APIs (`/api/*`) and persistent Socket.IO WebSocket channels (`/socket.io/*`), both reverse-proxied through Nginx (`client/nginx.conf`). Mongoose maps six MongoDB collections (`User`, `Flight`, `Booking`, `Destination`, `Review`, and `SupportMessage` — see UML Class Diagram in `docs/UML_DIAGRAMS.md`).

Concurrency is handled at two layers (see UML Sequence Diagram): when Traveller A clicks seat `5A` on `/flights/:flightId`, the browser emits `seat:hold` to `socketManager.js`, which records an expiring hold and broadcasts `seats:holds` to all sockets in room `flight:<id>`. Traveller B immediately sees `5A` disabled and pulsing amber. Upon checkout (`POST /api/bookings`), `bookingController.js` validates availability against MongoDB, appends seats to `Flight.bookedSeats`, recalculates `availableSeats`, releases temporary holds, and emits `flight:updated` and `seats:booked` globally.

### Design Practices (MVC, SOLID, DRY) & Security
- **MVC Architecture:** Models (`server/src/models/`) encapsulate schemas and invariants (e.g., `Flight` pre-save hook keeps `availableSeats` synchronized); controllers (`server/src/controllers/`) handle domain workflows; React components (`client/src/pages/`) render presentation state cleanly decoupled from HTTP transport (`client/src/services/api.js`).
- **SOLID Principles:** Single Responsibility separates pricing (`utils/pricing.js`), seat layout (`utils/seats.js`), PNR generation (`utils/pnr.js`), and socket state (`sockets/socketManager.js`). Dependency Inversion in `createApp({ socketManager })` allows tests to instantiate the Express app cleanly without binding fixed TCP ports.
- **DRY:** Reusable middleware (`validateBody(zodSchema)`, `authenticate`, `authorize('admin')`, and centralized `errorHandler`) eliminates duplicated validation and auth logic across all six routers.
- **Security:** Passwords are salted and hashed using `bcryptjs` (never returned via `select: false` and `user.toPublic()`), sessions use signed JWTs, auth routes are rate-limited (`express-rate-limit`), HTTP headers are hardened with `helmet`, and booking/review mutations enforce resource ownership checks (`403 Forbidden` on cross-user access).

---

## 3. Testing (~410 words)

A layered automated and manual testing strategy was applied across unit, integration, WebSocket, and system levels using **Vitest**, **Supertest**, **React Testing Library**, and **Socket.IO Client**, achieving **22 passing automated tests** (16 backend, 6 frontend) alongside 10 manual end-to-end test cases (`docs/TEST_PLAN.md`).

### Automated Unit, Integration & Real-Time WebSocket Tests
- **Unit Tests:** `server/tests/unit/pricing.test.js` and `seatsAndPnr.test.js` verify fare multipliers, child/infant ratios, 12% taxes, extra-legroom fees, promo codes, seat bounds, and PNR alphabet rules in isolation. Frontend `client/src/test/utils.test.js` validates URL search serialization and price formatters.
- **REST API & RBAC Integration Tests:** `auth.test.js`, `flightsAndDestinations.test.js`, and `bookingsAndReviews.test.js` run against an isolated MongoDB test database, asserting HTTP status codes (`201`, `401`, `403`, `409`), bcrypt hashing, seat double-booking prevention, atomic seat restoration on cancellation, and review rating aggregation.
- **Component Tests:** `client/src/test/components.test.jsx` verifies `SeatMap` disabled states for occupied and live-held seats, `FlightCard` rendering, and `Login` form interaction.
- **Multi-Client WebSocket Test:** `server/tests/integration/websockets.test.js` connects two real `socket.io-client` instances to verify concurrent seat holds, conflict rejection, live broadcast of REST flight status updates, and automatic hold release on disconnect:

```js
// Excerpt from server/tests/integration/websockets.test.js
const holdsPromise = waitForEvent(socketB, 'seats:holds')
const ackA = await new Promise((resolve) => {
  socketA.emit('seat:hold', { flightId, seatId: '5A', holderName: 'Client A' }, resolve)
})
expect(ackA.ok).toBe(true)
const holdsUpdate = await holdsPromise
expect(holdsUpdate.heldSeats.some((h) => h.seatId === '5A')).toBe(true)

const ackB = await new Promise((resolve) => {
  socketB.emit('seat:hold', { flightId, seatId: '5A', holderName: 'Client B' }, resolve)
})
expect(ackB.ok).toBe(false) // Conflicting hold rejected
```

This directly applies lecture concepts of **equivalence partitioning** (valid vs. conflicting seats), **boundary checking** (seat bounds, password lengths), and **stateful integration testing**.

### Usability Testing & Ethics
`[TODO: Conduct usability testing with 3–5 consenting participants using docs/TEST_PLAN.md Section 2 following University ethical requirements (informed consent, anonymised IDs P1–P5, right to withdraw). Insert your real participant count, task completion rates, observed usability issues, and any UI changes made here (~90 words).]`

---

## 4. DevOps Pipeline (~380 words)

SKYWAY uses a reproducible containerised development environment and an automated **GitHub Actions CI/CD pipeline** (`.github/workflows/ci.yml`) triggered on every `push` and `pull_request` to `main` and `develop`.

### Development Environment & Containerisation
Developers can run the full stack with a single command (`docker compose up --build`). `docker-compose.yml` orchestrates three isolated services: `mongo:7` with a persistent named volume and `mongosh` ping healthcheck; `skyway-server` (Node 22 Alpine) waiting until MongoDB is healthy before auto-seeding sample data; and `skyway-client` built via a two-stage Dockerfile (Vite production build copied into `nginx:1.27-alpine`). Local hot-reload development mirrors production routing via Vite's `/api` and `/socket.io` dev proxy, preventing CORS drift between environments.

### Continuous Integration Pipeline
The pipeline enforces four sequential quality gates implementing lecture DevOps principles of **fail-fast feedback**, **ephemeral test environments**, and **deployment verification**:

1. **Static Analysis (`lint`):** Runs `oxlint` across both `server` and `client` (currently 0 warnings, 0 errors), catching unused variables, React hook hazards, and syntax bugs in seconds.
2. **Backend Tests (`server-tests`):** Spins up an ephemeral `mongo:7` GitHub Actions service container, runs all Vitest unit, Supertest REST, RBAC, and Socket.IO integration tests with V8 coverage, and archives coverage reports as build artifacts.
3. **Frontend Verification (`client-tests-and-build`):** Executes React Testing Library tests, verifies the production Vite bundle compiles cleanly, and uploads `client/dist/` as an artifact.
4. **Distributed Container Smoke Test (`docker-smoke-test`):** Gated by `needs: [lint, server-tests, client-tests-and-build]`, builds and boots the full `docker compose` stack and curls `/api/health`, `/api/flights`, and `/` through Nginx:

```yaml
# Excerpt from .github/workflows/ci.yml
docker-smoke-test:
  needs: [lint, server-tests, client-tests-and-build]
  runs-on: ubuntu-latest
  steps:
    - uses: actions/checkout@v4
    - run: docker compose up -d --build
    - run: |
        curl -fsS http://127.0.0.1:3000/api/health
        curl -fsS http://127.0.0.1:3000/api/flights | grep -q '"SW-101"'
```

---

## 5. Evaluation (~270 words)

All core Stage 1 and Stage 2 objectives were delivered, transforming the initial static React prototype into a secure, real-time, distributed full-stack system. Every planned P0 and P1 feature—JWT/bcrypt authentication, RBAC Staff Portal, five-entity MongoDB CRUD, multi-client WebSocket seat holding, live status broadcasts, live support chat, automated tests, and Docker/CI verification—works end to end. Two planned stretches—multi-leg connecting itineraries and real third-party card settlement—were intentionally scoped out to preserve code quality and test coverage.

Automated testing proved particularly valuable during development. Writing Supertest integration tests uncovered a subtle seat-inventory edge case where cancelling an already-cancelled booking could have desynchronised `availableSeats`, and `oxlint`'s React hooks checks caught seven cascading `setState`-in-effect issues before production bundling. Equally, testing real multi-client Socket.IO connections exposed port conflicts on macOS (ports 5000/8080), prompting configurable container ports (`4000`/`3000`) via environment variables.

The chosen stack was well suited to the domain: **Node.js and Express** unified JavaScript across client and server, **MongoDB/Mongoose** cleanly modelled nested passenger manifests and dynamic seat arrays without rigid join tables, and **Socket.IO** simplified room-scoped broadcasts and automatic disconnect cleanup.

Key lessons for future projects include: (1) designing API contracts and Zod validation schemas before UI forms to prevent payload mismatches; (2) running containerised smoke tests early rather than near submission; and (3) externalising all ports and secrets via `.env` templates from day one so the system deploys seamlessly across different host machines.
