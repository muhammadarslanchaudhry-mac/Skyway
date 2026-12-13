import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest'
import request from 'supertest'
import bcrypt from 'bcryptjs'
import { createApp } from '../../src/app.js'
import { User } from '../../src/models/User.js'
import { connectTestDb, clearTestDb, closeTestDb } from './testDb.js'

const app = createApp()

describe('Auth & Security API (Integration)', () => {
  beforeAll(async () => {
    await connectTestDb()
  })

  beforeEach(async () => {
    await clearTestDb()
  })

  afterAll(async () => {
    await closeTestDb()
  })

  it('registers a user, hashes the password with bcrypt, and returns a JWT', async () => {
    const res = await request(app).post('/api/auth/register').send({
      firstName: 'Sara',
      lastName: 'Malik',
      email: 'sara@example.com',
      phone: '+92 300 1234567',
      password: 'Password123!',
    })

    expect(res.status).toBe(201)
    expect(res.body.ok).toBe(true)
    expect(res.body.token).toBeTruthy()
    expect(res.body.user.email).toBe('sara@example.com')
    expect(res.body.user.passwordHash).toBeUndefined()

    const stored = await User.findOne({ email: 'sara@example.com' }).select('+passwordHash')
    expect(stored.passwordHash).not.toBe('Password123!')
    expect(await bcrypt.compare('Password123!', stored.passwordHash)).toBe(true)
  })

  it('rejects duplicate email registration with 409', async () => {
    const payload = {
      firstName: 'Sara',
      lastName: 'Malik',
      email: 'dup@example.com',
      password: 'Password123!',
    }
    await request(app).post('/api/auth/register').send(payload)
    const dup = await request(app).post('/api/auth/register').send(payload)

    expect(dup.status).toBe(409)
    expect(dup.body.ok).toBe(false)
  })

  it('authenticates valid credentials, rejects bad passwords, and protects /me and admin routes', async () => {
    const reg = await request(app).post('/api/auth/register').send({
      firstName: 'Omar',
      lastName: 'Ali',
      email: 'omar@example.com',
      password: 'Password123!',
    })

    const badLogin = await request(app).post('/api/auth/login').send({
      email: 'omar@example.com',
      password: 'WrongPassword!',
    })
    expect(badLogin.status).toBe(401)

    const goodLogin = await request(app).post('/api/auth/login').send({
      email: 'omar@example.com',
      password: 'Password123!',
    })
    expect(goodLogin.status).toBe(200)
    const token = goodLogin.body.token

    // Unauthenticated access rejected
    const noAuth = await request(app).get('/api/auth/me')
    expect(noAuth.status).toBe(401)

    // Authenticated profile read & update
    const me = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`)
    expect(me.status).toBe(200)
    expect(me.body.user.id).toBe(reg.body.user.id)

    const patched = await request(app)
      .patch('/api/auth/me')
      .set('Authorization', `Bearer ${token}`)
      .send({ passportNumber: 'PK998877', nationality: 'Pakistan' })
    expect(patched.status).toBe(200)
    expect(patched.body.user.passportNumber).toBe('PK998877')

    // RBAC: regular customer cannot list all users
    const forbidden = await request(app).get('/api/auth/users').set('Authorization', `Bearer ${token}`)
    expect(forbidden.status).toBe(403)
  })
})
