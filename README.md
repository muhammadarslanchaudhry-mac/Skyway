# SKYWAY: Distributed Full-Stack Air Travel Booking System

**Author:** M. Arsalan (Student ID: 70209131)  
**Stack:** React 19 + Vite + Tailwind CSS v4 · Node.js + Express · MongoDB (Mongoose) · Socket.IO (WebSockets) · Docker Compose · GitHub Actions CI/CD

SKYWAY is an interactive, distributed full-stack air travel booking and airline operations platform built across three independently deployable tiers: a React single-page client, a Node.js REST & WebSocket server, and a MongoDB database.

## Key Capabilities

- **Full CRUD across 5 MongoDB Entities**
  - **Flights**: Search, filter (stops, airline, price, departure window), sort (`recommended`, `cheapest`, `fastest`, `departure`), plus Admin Create, Update (status, gate, fares), and Delete.
  - **Bookings**: Multi-passenger reservations with PNR generation, promo codes (`SKYWAY10`, `STUDENT15`, `WELCOME50`), seat reservation, online check-in, modification (contact, notes, seat swap), and cancellation with atomic seat restoration.
  - **Destinations**: Live destination directory with category filtering, flight count aggregation, plus Admin CRUD.
  - **Flight Reviews**: Authenticated travellers can post, edit, and delete reviews with live flight rating aggregation.
  - **Users**: Registration, login, profile management, password updates, and Role-Based Access Control (`customer` vs `admin`).
- **Real-Time Multi-Client WebSockets (Socket.IO)**
  - **Live Cabin Seat Map Holds**: Selecting a seat emits `seat:hold`; other connected browsers viewing the same flight immediately see the seat marked as held and cannot double-book it. Disconnecting releases temporary holds automatically.
  - **Live Flight Operations Broadcasts**: Changing a flight's status (`On Time`, `Boarding`, `Delayed`, `Cancelled`) or gate in the Staff Operations Portal broadcasts `flight:updated` to all connected clients with a live toast alert.
  - **Real-Time Customer ↔ Staff Support Chat**: Persistent live messaging backed by MongoDB `SupportMessage` documents.
  - **Live Presence Counter**: Displays connected clients in the navigation bar and Staff Portal.
- **Security**
  - `bcryptjs` salted password hashing (never returned by the API)
  - Signed JWT bearer authentication (`jsonwebtoken`)
  - Role-Based Access Control (`authorize('admin')`) & resource ownership checks
  - Zod schema validation, Helmet security headers, CORS, and rate limiting on `/api/auth`

## Demo Accounts (Auto-Seeded)

| Role | Email | Password | Capabilities |
| --- | --- | --- | --- |
| **Customer** | `traveller@skyway.aero` | `Travel123!` | Search, live seat map, book, check-in, modify/cancel trips, post reviews, live support |
| **Staff Admin** | `admin@skyway.aero` | `Admin123!` | All customer features + `/admin` Staff Portal (Flights/Destinations/Bookings CRUD + Live Support Desk) |

## Quick Start (Distributed Docker Containers)

```bash
docker compose up --build
```

- **Frontend (Nginx + API/WS Reverse Proxy):** http://localhost:3000
- **Backend API & Socket.IO Server:** http://localhost:4000/api/health
- **MongoDB:** `mongodb://localhost:27017/skyway`

To stop and remove containers:

```bash
docker compose down -v
```

## Local Development (Without Docker for Client/Server)

1. Ensure MongoDB is running locally at `mongodb://localhost:27017/skyway` (or run `docker compose up -d mongo`).
2. Install all dependencies:
   ```bash
   npm run install:all
   ```
3. Start the backend (auto-seeds on first boot):
   ```bash
   npm run dev:server
   ```
4. In a second terminal, start the React frontend:
   ```bash
   npm run dev:client
   ```
   Open http://localhost:5173.

## Automated Testing & Linting

```bash
npm run lint          # Static analysis (oxlint) across server and client
npm run test:server   # Backend unit, Supertest REST API, RBAC, and multi-client Socket.IO tests
npm run test:client   # Frontend unit & React Testing Library component tests
npm test              # Full test suite
npm run build         # Production Vite build check
```

## Project Structure

```text
skyway/
├── .github/workflows/ci.yml   # GitHub Actions CI/CD (lint, server tests, client tests, Docker smoke test)
├── docker-compose.yml         # Distributed 3-container orchestration (mongo, server, client)
├── docs/                      # Assessment 2 report draft, UML diagrams, test plan, 4-min video script
├── server/
│   ├── Dockerfile
│   ├── src/
│   │   ├── config/            # Environment & MongoDB connection
│   │   ├── controllers/       # MVC controllers (auth, flight, booking, destination, review, support)
│   │   ├── middleware/        # JWT auth, RBAC authorize, Zod validate, error handler
│   │   ├── models/            # Mongoose schemas (User, Flight, Booking, Destination, Review, SupportMessage)
│   │   ├── routes/            # Express REST routers
│   │   ├── seed/              # Idempotent database seeder
│   │   ├── sockets/           # Socket.IO real-time seat holds, broadcasts & support chat
│   │   └── utils/             # Pricing engine, seat map generator, PNR generator, Zod schemas
│   └── tests/                 # Unit, REST integration, and multi-client WebSocket tests
└── client/
    ├── Dockerfile & nginx.conf
    └── src/
        ├── components/        # Navbar, Layout, FlightSearchForm, FlightCard, SeatMap, LiveSupportDrawer
        ├── context/           # AuthContext (JWT), SocketContext (Socket.IO), BookingContext
        ├── pages/             # Home, FlightResults, FlightDetails, PassengerDetails, Payment, Confirmation, Dashboard, AdminDashboard, Destinations, About, Login, Register
        ├── services/api.js    # Centralized REST API client
        ├── test/              # Vitest + React Testing Library tests
        └── utils/             # Currency/date formatters, search URL serializer, fare estimator
```
