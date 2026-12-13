# SKYWAY — 4-Minute Demonstration Video Script (Deliverable 3)

> **Brief Rules Reminder:**
> - **Maximum length:** 4 minutes (aim for **3:40–3:50** so nothing is cut off).
> - **Narration:** Must be narrated in **your own voice** (no text-to-speech / AI voice).
> - **Upload:** Unlisted YouTube video, link placed on **Page 1** of your PDF report, accessible for at least 2 months.

---

## Pre-Recording Setup Checklist
1. Start the distributed stack: `docker compose up --build` (open at `http://localhost:3000`).
2. Arrange **two browser windows side-by-side** (Left = Customer normal window, Right = Staff Admin incognito window).
3. Have a terminal tab ready in VS Code / Terminal for `npm test`.
4. Have your **GitHub Classroom repository** open in a browser tab showing the green **Actions → SKYWAY CI/CD Pipeline** run.

---

## Timed Script (Target: 3 min 45 sec)

### [0:00 – 0:25] Introduction & Distributed Architecture (25s)
- **Screen:** Homepage (`http://localhost:3000`) + quick glance at `docker compose ps` showing `skyway-client`, `skyway-server`, and `skyway-mongo` running healthy.
- **Narration:**  
  "Hi, I'm M. Arsalan, and this is SKYWAY, my distributed full-stack air travel booking system. It runs across three Docker containers: a React 19 and Tailwind frontend served through Nginx, a Node.js and Express REST and Socket.IO backend, and a MongoDB database. Notice the live presence indicator in the navbar showing two connected WebSocket clients."

### [0:25 – 1:15] Live Flight Search, Filtering & Real-Time Multi-Client Seat Map (50s)
- **Screen:** Left window searches `Lahore (LHE)` to `Dubai (DXB)` -> `/flights`. Filter by `Non-stop`, sort by `Cheapest`. Open `SW-101` in **both** Left and Right windows.
- **Narration:**  
  "Searching Lahore to Dubai queries our MongoDB flights collection via the REST API, with live filtering by stops, price, airline, and departure window. Now both browser windows are viewing Flight SW-101. Watch what happens when the traveller on the left clicks extra-legroom seat 5A: a `seat:hold` WebSocket event immediately locks seat 5A in amber on the right-hand client, preventing double-booking in real time."

### [1:15 – 1:55] Authentication, End-to-End Booking CRUD & Seat Release (40s)
- **Screen:** Left window clicks *Continue to passengers*, fills traveller details, proceeds to *Payment*, applies promo code `SKYWAY10`, clicks *Confirm & Pay*. Shows Confirmation PNR. Then opens *My Bookings* (`/dashboard`), clicks **Check in**, **Modify**, and **Cancel**.
- **Narration:**  
  "After logging in with JWT authentication and bcrypt-hashed passwords, I enter passenger details, apply promo code `SKYWAY10` for a 10% server-verified discount, and confirm the booking. SKYWAY generates a 6-character PNR, persists the booking in MongoDB, and permanently marks seat 5A occupied across clients. In My Bookings, customers have full CRUD control: checking in online, modifying seat or contact details, and cancelling—which automatically releases seats back to the flight."

### [1:55 – 2:45] Staff Admin Portal (RBAC), Live Broadcasts & Support Chat (50s)
- **Screen:** Right window logs in as Staff Admin (`admin@skyway.aero`) -> `/admin`. Changes `SW-101` status from `On Time` to `Delayed` (Left window immediately pops up live WebSocket toast & updates badge!). Switches to *Destinations CRUD* or *Flights CRUD* briefly. Opens *Live Support* in Left window, sends a message, and replies in Right window's *Live Support Desk*.
- **Narration:**  
  "Role-based access control protects the Staff Operations Portal for admin accounts. Staff can create, edit, and delete flights, destinations, and manage all bookings. When I change SW-101's status to Delayed here on the right, Socket.IO broadcasts `flight:updated` to every connected client—instantly displaying a live alert on the left. Finally, customers can message airline staff in real time through the MongoDB-backed Live Support chat."

### [2:45 – 3:15] Automated Testing Suite (30s)
- **Screen:** Switch to Terminal and run `npm run lint && npm test` (showing 0 lint warnings/errors, server unit + Supertest REST + RBAC + multi-client Socket.IO tests passing, and client Vitest + React Testing Library tests passing).
- **Narration:**  
  "For quality assurance, I implemented automated static analysis with oxlint plus unit, REST API integration, RBAC security, multi-client WebSocket, and React component tests using Vitest, Supertest, and React Testing Library. Every test runs cleanly against MongoDB and verifies real-time socket events and seat conflict protection."

### [3:15 – 3:45] GitHub Actions CI/CD Pipeline & Wrap-up (30s)
- **Screen:** Show `.github/workflows/ci.yml` briefly, then the **GitHub Actions** tab with a green pipeline run showing all 4 jobs (`Static Analysis & Linting`, `Backend Unit, API & WebSocket Tests`, `Frontend Tests & Production Build`, and `Distributed Docker Container Verification`).
- **Narration:**  
  "Every push triggers our GitHub Actions CI/CD pipeline, which runs linting, executes backend tests against a MongoDB 7 service container with coverage artifacts, tests and builds the React client, and boots the full Docker Compose stack to smoke-test the live endpoints. Thanks for watching!"
