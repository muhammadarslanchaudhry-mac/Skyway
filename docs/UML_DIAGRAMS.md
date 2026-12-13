# SKYWAY UML Architecture Diagrams

These Mermaid UML diagrams are ready to embed directly into your Assessment 2 Report (Deliverable 1) or export to PNG/SVG via [Mermaid Live](https://mermaid.live).

## 1. UML Component Diagram (Distributed Multi-Container Architecture)

```mermaid
flowchart LR
  subgraph ClientTier["Client Tier (Browser / Nginx Container :3000)"]
    SPA["React 19 SPA\n(Pages, SeatMap, Admin Portal)"]
    AuthCtx["AuthContext\n(JWT Session)"]
    SocketCtx["SocketContext\n(Socket.IO Client)"]
    ApiSvc["REST API Service\n(fetch)"]
    Nginx["Nginx Reverse Proxy\n(/api & /socket.io)"]
    SPA --> AuthCtx
    SPA --> SocketCtx
    SPA --> ApiSvc
    ApiSvc --> Nginx
    SocketCtx --> Nginx
  end

  subgraph ServerTier["Application Tier (Node.js Container :4000)"]
    Express["Express REST API\n(Helmet, CORS, Rate Limit)"]
    MW["Auth, RBAC & Zod\nMiddleware"]
    Controllers["MVC Controllers\n(Auth, Flight, Booking,\nDestination, Review, Support)"]
    SocketMgr["SocketManager\n(Seat Holds, Status Broadcast,\nLive Support Rooms)"]
    Mongoose["Mongoose ODM"]
    Express --> MW --> Controllers --> Mongoose
    Controllers -. "broadcasts" .-> SocketMgr
    SocketMgr --> Mongoose
  end

  subgraph DataTier["Database Tier (MongoDB Container :27017)"]
    Mongo[("MongoDB 7\nUsers, Flights, Bookings,\nDestinations, Reviews,\nSupportMessages")]
  end

  Nginx -- "HTTP / JSON" --> Express
  Nginx -- "WebSocket (WSS/WS)" --> SocketMgr
  Mongoose -- "TCP Wire Protocol" --> Mongo
```

## 2. UML Class Diagram (Domain Data Models)

```mermaid
classDiagram
  class User {
    +ObjectId _id
    +String firstName
    +String lastName
    +String email
    +String phone
    +String passportNumber
    +String nationality
    -String passwordHash
    +String role
    +toPublic() Object
  }

  class Flight {
    +ObjectId _id
    +String flightNumber
    +String airline
    +Airport origin
    +Airport destination
    +String departureTime
    +String arrivalTime
    +Number durationMinutes
    +Number stops
    +String gate
    +String status
    +Fares fares
    +String[] bookedSeats
    +Number totalSeats
    +Number availableSeats
    +Number averageRating
  }

  class Booking {
    +ObjectId _id
    +String reference
    +ObjectId user
    +ObjectId flight
    +String tripType
    +String departDate
    +String cabin
    +Passenger[] passengers
    +String[] seats
    +Pricing pricing
    +String status
  }

  class Destination {
    +ObjectId _id
    +String slug
    +String city
    +String country
    +String airportCode
    +Number fromPrice
    +String tag
    +Boolean featured
  }

  class Review {
    +ObjectId _id
    +ObjectId flight
    +ObjectId user
    +Number rating
    +String title
    +String comment
    +String cabinFlown
  }

  class SupportMessage {
    +ObjectId _id
    +String roomId
    +String senderName
    +String senderRole
    +String text
    +Date createdAt
  }

  User "1" --> "0..*" Booking : places
  Flight "1" --> "0..*" Booking : scheduled for
  User "1" --> "0..*" Review : authors
  Flight "1" --> "0..*" Review : rated by
  Flight "0..*" ..> "1" Destination : serves airportCode
```

## 3. UML Sequence Diagram (Real-Time Multi-Client Seat Hold & Booking)

```mermaid
sequenceDiagram
  actor ClientA as Traveller A (Browser 1)
  actor ClientB as Traveller B (Browser 2)
  participant WS as Socket.IO Server
  participant API as Express Booking Controller
  participant DB as MongoDB

  ClientA->>WS: flight:join (flightId)
  ClientB->>WS: flight:join (flightId)
  ClientA->>WS: seat:hold (seat 5A)
  WS-->>ClientA: ack { ok: true }
  WS-->>ClientB: seats:holds [5A held by Traveller A]
  Note over ClientB: Seat 5A pulses amber & is disabled

  ClientA->>API: POST /api/bookings (JWT, seat 5A, promo)
  API->>DB: Verify seat 5A available & push to Flight.bookedSeats
  API->>DB: Insert Booking document (PNR generated)
  DB-->>API: Saved Booking + Updated Flight
  API->>WS: releaseSeatsForFlight & broadcastFlightUpdated
  WS-->>ClientB: seats:booked [5A occupied, availableSeats - 1]
  API-->>ClientA: 201 Created (Booking + PNR)
```
