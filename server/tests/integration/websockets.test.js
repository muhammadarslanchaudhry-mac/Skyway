import http from 'node:http'
import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest'
import { io as createClient } from 'socket.io-client'
import request from 'supertest'
import bcrypt from 'bcryptjs'
import { createApp } from '../../src/app.js'
import { createSocketManager } from '../../src/sockets/socketManager.js'
import { User } from '../../src/models/User.js'
import { Flight } from '../../src/models/Flight.js'
import { SupportMessage } from '../../src/models/SupportMessage.js'
import { signToken } from '../../src/middleware/auth.js'
import { connectTestDb, clearTestDb, closeTestDb } from './testDb.js'

function waitForEvent(socket, eventName, timeoutMs = 4000) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`Timed out waiting for ${eventName}`)), timeoutMs)
    socket.once(eventName, (payload) => {
      clearTimeout(timer)
      resolve(payload)
    })
  })
}

describe('Real-Time Multi-Client WebSockets (Integration)', () => {
  let app
  let httpServer
  let baseUrl
  let socketA
  let socketB

  beforeAll(async () => {
    await connectTestDb()
    app = createApp()
    httpServer = http.createServer(app)
    const socketManager = createSocketManager(httpServer, { corsOrigin: '*' })
    app.set('socketManager', socketManager)

    await new Promise((resolve) => {
      httpServer.listen(0, '127.0.0.1', () => {
        const { port } = httpServer.address()
        baseUrl = `http://127.0.0.1:${port}`
        resolve()
      })
    })
  })

  beforeEach(async () => {
    await clearTestDb()
  })

  afterAll(async () => {
    socketA?.disconnect()
    socketB?.disconnect()
    await new Promise((resolve) => httpServer.close(resolve))
    await closeTestDb()
  })

  it('synchronises live seat holds across two clients, blocks conflicting holds, and broadcasts flight updates & support messages', async () => {
    socketA = createClient(baseUrl, { transports: ['websocket'] })
    socketB = createClient(baseUrl, { transports: ['websocket'] })

    await Promise.all([waitForEvent(socketA, 'connect'), waitForEvent(socketB, 'connect')])

    const flightId = 'flight-ws-demo-1'
    socketA.emit('flight:join', { flightId })
    socketB.emit('flight:join', { flightId })
    await Promise.all([waitForEvent(socketA, 'seats:holds'), waitForEvent(socketB, 'seats:holds')])

    // Client A holds seat 5A -> Client B receives the live hold update
    const holdsPromise = waitForEvent(socketB, 'seats:holds')
    const ackA = await new Promise((resolve) => {
      socketA.emit('seat:hold', { flightId, seatId: '5A', holderName: 'Client A' }, resolve)
    })
    expect(ackA.ok).toBe(true)

    const holdsUpdate = await holdsPromise
    expect(holdsUpdate.heldSeats.some((h) => h.seatId === '5A' && h.holderName === 'Client A')).toBe(true)

    // Client B cannot steal seat 5A while Client A holds it
    const ackB = await new Promise((resolve) => {
      socketB.emit('seat:hold', { flightId, seatId: '5A', holderName: 'Client B' }, resolve)
    })
    expect(ackB.ok).toBe(false)

    // Real-time Customer <-> Staff support chat persistence & delivery
    socketA.emit('support:join', { roomId: 'room-demo', role: 'customer' })
    socketB.emit('support:join', { roomId: 'room-demo', role: 'admin' })
    await new Promise((r) => setTimeout(r, 80))

    const staffMsgPromise = waitForEvent(socketB, 'support:message')
    const msgAck = await new Promise((resolve) => {
      socketA.emit(
        'support:message',
        {
          roomId: 'room-demo',
          senderName: 'Ayesha',
          senderRole: 'customer',
          text: 'Can I upgrade my baggage allowance?',
        },
        resolve,
      )
    })
    expect(msgAck.ok).toBe(true)

    const staffReceived = await staffMsgPromise
    expect(staffReceived.text).toBe('Can I upgrade my baggage allowance?')
    expect(await SupportMessage.countDocuments({ roomId: 'room-demo' })).toBe(1)

    // Admin REST PATCH broadcasts live flight:updated to connected WebSocket clients
    const admin = await User.create({
      firstName: 'Admin',
      lastName: 'Ops',
      email: 'ops@skyway.aero',
      passwordHash: await bcrypt.hash('Admin123!', 10),
      role: 'admin',
    })
    const flight = await Flight.create({
      flightNumber: 'SW-888',
      airline: 'SKYWAY Air',
      airlineCode: 'SW',
      origin: { code: 'LHE', city: 'Lahore', country: 'Pakistan', airportName: 'Allama Iqbal' },
      destination: { code: 'DXB', city: 'Dubai', country: 'UAE', airportName: 'Dubai Int' },
      departureTime: '08:00',
      arrivalTime: '10:30',
      durationMinutes: 210,
      fares: { economy: 210, premium: 320, business: 590, first: 950 },
    })

    const flightBroadcastPromise = waitForEvent(socketB, 'flight:updated')
    const patchRes = await request(app)
      .patch(`/api/flights/${flight._id}`)
      .set('Authorization', `Bearer ${signToken(admin)}`)
      .send({ status: 'Delayed', gate: 'C09' })
    expect(patchRes.status).toBe(200)

    const broadcast = await flightBroadcastPromise
    expect(broadcast.flight.status).toBe('Delayed')
    expect(broadcast.flight.gate).toBe('C09')

    // Disconnecting Client A automatically releases seat 5A for Client B
    const releasePromise = waitForEvent(socketB, 'seats:holds')
    socketA.disconnect()
    const afterDisconnect = await releasePromise
    expect(afterDisconnect.heldSeats).toHaveLength(0)
  })
})
