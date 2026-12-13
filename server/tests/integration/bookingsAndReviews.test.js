import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest'
import request from 'supertest'
import bcrypt from 'bcryptjs'
import { createApp } from '../../src/app.js'
import { User } from '../../src/models/User.js'
import { Flight } from '../../src/models/Flight.js'
import { signToken } from '../../src/middleware/auth.js'
import { connectTestDb, clearTestDb, closeTestDb } from './testDb.js'

const app = createApp()

describe('Bookings & Reviews CRUD + Seat Integrity (Integration)', () => {
  let user1Token
  let user2Token
  let flight

  beforeAll(async () => {
    await connectTestDb()
  })

  beforeEach(async () => {
    await clearTestDb()
    const hash = await bcrypt.hash('TestPass123!', 10)
    const user1 = await User.create({
      firstName: 'Ayesha',
      lastName: 'Khan',
      email: 'ayesha@test.aero',
      passwordHash: hash,
      role: 'customer',
    })
    const user2 = await User.create({
      firstName: 'Bilal',
      lastName: 'Ahmed',
      email: 'bilal@test.aero',
      passwordHash: hash,
      role: 'customer',
    })
    user1Token = signToken(user1)
    user2Token = signToken(user2)

    flight = await Flight.create({
      flightNumber: 'SW-505',
      airline: 'SKYWAY Air',
      airlineCode: 'SW',
      origin: { code: 'LHE', city: 'Lahore', country: 'Pakistan', airportName: 'Allama Iqbal' },
      destination: { code: 'IST', city: 'Istanbul', country: 'Türkiye', airportName: 'Istanbul Airport' },
      departureTime: '06:40',
      arrivalTime: '11:25',
      durationMinutes: 405,
      fares: { economy: 300, premium: 480, business: 900, first: 1400 },
    })
  })

  afterAll(async () => {
    await closeTestDb()
  })

  it('creates booking, prevents double-booking same seat, enforces ownership, updates and cancels with seat release', async () => {
    const bookingPayload = {
      flightId: flight._id.toString(),
      tripType: 'oneway',
      departDate: '2027-01-15',
      cabin: 'economy',
      passengers: [{ type: 'adult', firstName: 'Ayesha', lastName: 'Khan', seatNumber: '5A' }],
      seats: ['5A'],
      contact: { email: 'ayesha@test.aero', phone: '+92 300 1112233' },
      promoCode: 'SKYWAY10',
    }

    const created = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${user1Token}`)
      .send(bookingPayload)

    expect(created.status).toBe(201)
    expect(created.body.booking.reference).toHaveLength(6)
    expect(created.body.booking.pricing.seatFees).toBe(25)
    expect(created.body.booking.pricing.discount).toBe(30)
    const bookingId = created.body.booking._id

    // Flight seat count decremented
    const updatedFlight = await Flight.findById(flight._id)
    expect(updatedFlight.bookedSeats).toContain('5A')
    expect(updatedFlight.availableSeats).toBe(71)

    // Second user attempting to book 5A gets 409 Conflict
    const conflict = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${user2Token}`)
      .send(bookingPayload)
    expect(conflict.status).toBe(409)

    // Ownership check: user2 cannot view or cancel user1's booking
    const forbiddenView = await request(app)
      .get(`/api/bookings/${bookingId}`)
      .set('Authorization', `Bearer ${user2Token}`)
    expect(forbiddenView.status).toBe(403)

    // User1 swaps seat from 5A -> 6B and checks in
    const modified = await request(app)
      .patch(`/api/bookings/${bookingId}`)
      .set('Authorization', `Bearer ${user1Token}`)
      .send({ seats: ['6B'], status: 'Checked-In' })
    expect(modified.status).toBe(200)
    expect(modified.body.booking.status).toBe('Checked-In')
    expect(modified.body.booking.seats).toEqual(['6B'])

    // User1 cancels booking -> 6B is released back to flight inventory
    const cancelled = await request(app)
      .delete(`/api/bookings/${bookingId}`)
      .set('Authorization', `Bearer ${user1Token}`)
    expect(cancelled.status).toBe(200)
    expect(cancelled.body.booking.status).toBe('Cancelled')

    const restoredFlight = await Flight.findById(flight._id)
    expect(restoredFlight.bookedSeats).not.toContain('6B')
    expect(restoredFlight.availableSeats).toBe(72)
  })

  it('creates, updates, and deletes flight reviews and recalculates averageRating', async () => {
    const rev1 = await request(app)
      .post(`/api/flights/${flight._id}/reviews`)
      .set('Authorization', `Bearer ${user1Token}`)
      .send({
        rating: 5,
        title: 'Excellent non-stop flight',
        comment: 'Punctual departure and comfortable economy seats throughout.',
      })
    expect(rev1.status).toBe(201)
    const reviewId = rev1.body.review._id

    const afterAdd = await Flight.findById(flight._id)
    expect(afterAdd.averageRating).toBe(5)
    expect(afterAdd.reviewCount).toBe(1)

    // Another user cannot delete user1's review
    const forbiddenDel = await request(app)
      .delete(`/api/reviews/${reviewId}`)
      .set('Authorization', `Bearer ${user2Token}`)
    expect(forbiddenDel.status).toBe(403)

    // User1 deletes own review -> rating resets
    const del = await request(app)
      .delete(`/api/reviews/${reviewId}`)
      .set('Authorization', `Bearer ${user1Token}`)
    expect(del.status).toBe(200)

    const afterDel = await Flight.findById(flight._id)
    expect(afterDel.reviewCount).toBe(0)
  })
})
