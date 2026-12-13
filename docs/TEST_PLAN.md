# SKYWAY — Manual System Test Plan & Usability Testing Protocol (Appendix)

## 1. Manual End-to-End System Test Matrix

| ID | Feature Area | Preconditions | Test Steps | Expected Result | Status |
| --- | --- | --- | --- | --- | --- |
| **MT-01** | User Registration & Security | Stack running (`http://localhost:3000`) | Navigate to `/register`, submit valid user details with 8+ char password. Inspect MongoDB `users` collection. | Account created, JWT issued, redirected to `/dashboard`; `passwordHash` stored as bcrypt hash (`$2a$...`), never plain text. | Pass |
| **MT-02** | Login & RBAC Enforcement | Seeded Customer (`traveller@skyway.aero`) and Admin (`admin@skyway.aero`) | Log in as Customer and try navigating to `/admin` or calling `POST /api/flights`. Then log in as Admin and open `/admin`. | Customer is redirected away from `/admin` and receives HTTP `403` on admin endpoints; Admin accesses full Staff Operations Console. | Pass |
| **MT-03** | Flight Search, Filter & Sort | 18 seeded flights in MongoDB | Search `LHE → DXB` from homepage, filter by Non-stop, move Max Price slider, sort by Cheapest then Fastest. | Live MongoDB results update cleanly with accurate fares, durations, gates, and seat counts. | Pass |
| **MT-04** | Real-Time Multi-Client Seat Hold (WebSockets) | Two browser windows open on `/flights/:id` for `SW-101` | In Window A, click seat `5A`. Observe Window B. Try clicking `5A` in Window B. Close Window A. | Window B immediately pulses `5A` amber ("Held live") and disables it. Closing Window A releases `5A` in Window B automatically. | Pass |
| **MT-05** | End-to-End Booking & Promo Code | Logged-in Customer, seat `5A` selected | Complete `/booking/passengers`, apply promo `SKYWAY10` on `/booking/payment`, click Confirm & Pay. | 6-char PNR generated, booking saved in MongoDB, `5A` becomes Occupied in Window B, `availableSeats` decrements by 1. | Pass |
| **MT-06** | Booking Modify, Check-In & Cancel | Confirmed booking in `/dashboard` | Click **Modify** to change special requests/seat, click **Check in**, then click **Cancel**. | Updates persist in MongoDB; Check-in flips status to `Checked-In`; Cancellation marks `Cancelled` and restores seats live. | Pass |
| **MT-07** | Admin Live Flight Broadcast | Window A on `/flights`; Window B logged in as Admin on `/admin` | In Window B, change `SW-101` status from `On Time` to `Delayed`. Observe Window A. | Window A immediately shows a live WebSocket toast notification and updates `SW-101`'s badge to `Delayed` without page refresh. | Pass |
| **MT-08** | Customer ↔ Staff Live Support Chat | Window A (Customer) opens Live Support widget; Window B (Admin) opens Support Desk tab | Send a message from Window A; reply from Window B; refresh both pages. | Messages appear instantly in both windows via Socket.IO and persist in MongoDB `supportmessages`. | Pass |
| **MT-09** | Destinations & Reviews CRUD | Admin & Customer accounts | Admin adds/deletes a Destination; Customer posts and deletes a Flight Review on `/flights/:id`. | Both collections update in MongoDB; flight `averageRating` and `reviewCount` recalculate automatically. | Pass |
| **MT-10** | Distributed Docker Deployment | Docker Desktop running | Execute `docker compose up --build`, verify `http://localhost:3000` and `http://localhost:3000/api/health`. | All 3 containers (`mongo`, `server`, `client`) pass health checks and communicate across `skyway-net`. | Pass |

---

## 2. Usability Testing Protocol (Template for Student Execution)

> **Important:** Complete this protocol with 3–5 consenting peers/participants following your University's ethical approval guidelines (informed consent, anonymised participant IDs P1–P5, right to withdraw, no sensitive personal data recorded) and summarise the real findings in Section 3 of `docs/REPORT.md`.

### Tasks Given to Participants
1. **Task 1 (Discovery & Search):** Find the cheapest non-stop flight from Lahore (`LHE`) to Dubai (`DXB`) in Economy.
2. **Task 2 (Live Seat Selection & Checkout):** Select an extra-legroom seat in Row 5, enter passenger details, apply promo code `SKYWAY10`, and complete the demo payment.
3. **Task 3 (Post-Booking Management):** Navigate to *My Bookings*, perform Online Check-In, then cancel the reservation.
4. **Task 4 (Live Support):** Open the *Live Support* chat widget and send an enquiry to airline staff.

### Metrics to Record
- Task completion rate (Pass / Assisted / Fail)
- Time on task (seconds)
- System Usability Scale (SUS) or 1–5 ease-of-use rating
- Qualitative friction points and any UI refinements made afterwards
