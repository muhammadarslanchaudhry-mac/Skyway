import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest'
import request from 'supertest'
import { createApp } from '../../src/app.js'
import { User } from '../../src/models/User.js'
import { SupportMessage } from '../../src/models/SupportMessage.js'
import { signToken } from '../../src/middleware/auth.js'
import { connectTestDb, clearTestDb, closeTestDb } from './testDb.js'

const app = createApp()

describe('Support Messages Access Control (Integration)', () => {
  beforeAll(async () => {
    await connectTestDb()
  })

  beforeEach(async () => {
    await clearTestDb()
  })

  afterAll(async () => {
    await closeTestDb()
  })

  it('rejects unauthenticated requests with 401', async () => {
    const res = await request(app).get('/api/support/messages')
    expect(res.status).toBe(401)
    expect(res.body.ok).toBe(false)
  })

  it('allows a customer to view only their own room and rejects other rooms with 403', async () => {
    const customerA = await User.create({
      firstName: 'Ayesha',
      lastName: 'Khan',
      email: 'ayesha@example.com',
      passwordHash: 'hashed-pass',
      role: 'customer',
    })
    const customerB = await User.create({
      firstName: 'Bilal',
      lastName: 'Ahmed',
      email: 'bilal@example.com',
      passwordHash: 'hashed-pass',
      role: 'customer',
    })

    await SupportMessage.create([
      {
        roomId: customerA.email,
        senderId: customerA._id.toString(),
        senderName: 'Ayesha Khan',
        senderRole: 'customer',
        text: 'Need help with my seat.',
      },
      {
        roomId: customerB.email,
        senderId: customerB._id.toString(),
        senderName: 'Bilal Ahmed',
        senderRole: 'customer',
        text: 'Private baggage inquiry.',
      },
    ])

    const tokenA = signToken(customerA)

    const ownRes = await request(app)
      .get('/api/support/messages')
      .set('Authorization', `Bearer ${tokenA}`)

    expect(ownRes.status).toBe(200)
    expect(ownRes.body.ok).toBe(true)
    expect(ownRes.body.messages).toHaveLength(1)
    expect(ownRes.body.messages[0].roomId).toBe(customerA.email)

    const otherRes = await request(app)
      .get(`/api/support/messages?roomId=${encodeURIComponent(customerB.email)}`)
      .set('Authorization', `Bearer ${tokenA}`)

    expect(otherRes.status).toBe(403)
    expect(otherRes.body.ok).toBe(false)
  })

  it('allows an admin to view all rooms or filter by a specific room', async () => {
    const admin = await User.create({
      firstName: 'Admin',
      lastName: 'User',
      email: 'admin@example.com',
      passwordHash: 'hashed-pass',
      role: 'admin',
    })

    await SupportMessage.create([
      {
        roomId: 'a@example.com',
        senderId: '1',
        senderName: 'User A',
        senderRole: 'customer',
        text: 'Msg A',
      },
      {
        roomId: 'b@example.com',
        senderId: '2',
        senderName: 'User B',
        senderRole: 'customer',
        text: 'Msg B',
      },
    ])

    const adminToken = signToken(admin)

    const allRes = await request(app)
      .get('/api/support/messages')
      .set('Authorization', `Bearer ${adminToken}`)

    expect(allRes.status).toBe(200)
    expect(allRes.body.messages).toHaveLength(2)

    const filteredRes = await request(app)
      .get('/api/support/messages?roomId=b@example.com')
      .set('Authorization', `Bearer ${adminToken}`)

    expect(filteredRes.status).toBe(200)
    expect(filteredRes.body.messages).toHaveLength(1)
    expect(filteredRes.body.messages[0].roomId).toBe('b@example.com')
  })
})
