import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest'
import request from 'supertest'
import bcrypt from 'bcryptjs'
import { createApp } from '../../src/app.js'
import { User } from '../../src/models/User.js'
import { signToken } from '../../src/middleware/auth.js'
import { connectTestDb, clearTestDb, closeTestDb } from './testDb.js'

const app = createApp()

const SAMPLE_FLIGHT = {
  flightNumber: 'SW-777',
  airline: 'SKYWAY Air',
  airlineCode: 'SW',
  origin: { code: 'LHE', city: 'Lahore', country: 'Pakistan', airportName: 'Allama Iqbal International' },
  destination: { code: 'DXB', city: 'Dubai', country: 'UAE', airportName: 'Dubai International' },
  departureTime: '09:00',
  arrivalTime: '11:30',
  durationMinutes: 210,
  stops: 0,
  gate: 'A04',
  fares: { economy: 200, premium: 320, business: 600, first: 950 },
}

const SAMPLE_DESTINATION = {
  slug: 'tokyo',
  city: 'Tokyo',
  country: 'Japan',
  airportCode: 'HND',
  image: 'photo-1540959733332-eab4deabeeaf',
  alt: 'Tokyo skyline at dusk',
  description: 'Shibuya crossings, historic shrines and world-renowned cuisine.',
  fromPrice: 680,
  tag: 'Culture',
}

describe('Flights & Destinations CRUD + RBAC (Integration)', () => {
  let adminToken
  let customerToken

  beforeAll(async () => {
    await connectTestDb()
  })

  beforeEach(async () => {
    await clearTestDb()
    const hash = await bcrypt.hash('TestPass123!', 10)
    const admin = await User.create({
      firstName: 'Admin',
      lastName: 'User',
      email: 'admin@test.aero',
      passwordHash: hash,
      role: 'admin',
    })
    const customer = await User.create({
      firstName: 'Customer',
      lastName: 'User',
      email: 'cust@test.aero',
      passwordHash: hash,
      role: 'customer',
    })
    adminToken = signToken(admin)
    customerToken = signToken(customer)
  })

  afterAll(async () => {
    await closeTestDb()
  })

  it('enforces admin RBAC and performs full CRUD on Flights', async () => {
    // Customer forbidden from creating flight
    const custAttempt = await request(app)
      .post('/api/flights')
      .set('Authorization', `Bearer ${customerToken}`)
      .send(SAMPLE_FLIGHT)
    expect(custAttempt.status).toBe(403)

    // Admin creates flight
    const created = await request(app)
      .post('/api/flights')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(SAMPLE_FLIGHT)
    expect(created.status).toBe(201)
    const flightId = created.body.flight._id
    expect(created.body.flight.availableSeats).toBe(72)

    // Public search & filter
    const search = await request(app).get('/api/flights?from=LHE&to=DXB&stops=0')
    expect(search.status).toBe(200)
    expect(search.body.count).toBe(1)

    // Admin updates flight status and gate
    const updated = await request(app)
      .patch(`/api/flights/${flightId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'Boarding', gate: 'B12' })
    expect(updated.status).toBe(200)
    expect(updated.body.flight.status).toBe('Boarding')
    expect(updated.body.flight.gate).toBe('B12')

    // Admin deletes flight
    const deleted = await request(app)
      .delete(`/api/flights/${flightId}`)
      .set('Authorization', `Bearer ${adminToken}`)
    expect(deleted.status).toBe(200)
    expect(deleted.body.deletedId).toBe(flightId)
  })

  it('performs full CRUD on Destinations with RBAC protection', async () => {
    const forbidden = await request(app)
      .post('/api/destinations')
      .set('Authorization', `Bearer ${customerToken}`)
      .send(SAMPLE_DESTINATION)
    expect(forbidden.status).toBe(403)

    const created = await request(app)
      .post('/api/destinations')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(SAMPLE_DESTINATION)
    expect(created.status).toBe(201)
    const destId = created.body.destination._id

    const list = await request(app).get('/api/destinations?tag=Culture')
    expect(list.status).toBe(200)
    expect(list.body.count).toBe(1)

    const updated = await request(app)
      .patch(`/api/destinations/${destId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ fromPrice: 640 })
    expect(updated.status).toBe(200)
    expect(updated.body.destination.fromPrice).toBe(640)

    const removed = await request(app)
      .delete(`/api/destinations/${destId}`)
      .set('Authorization', `Bearer ${adminToken}`)
    expect(removed.status).toBe(200)
  })
})
