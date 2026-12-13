import bcrypt from 'bcryptjs'
import { User } from '../models/User.js'
import { signToken } from '../middleware/auth.js'
import { AppError } from '../utils/AppError.js'

const BCRYPT_ROUNDS = 10

export async function register(req, res, next) {
  try {
    const { firstName, lastName, email, phone, password } = req.body
    const normalizedEmail = email.toLowerCase()

    const existing = await User.findOne({ email: normalizedEmail })
    if (existing) {
      throw new AppError('An account with this email already exists. Try logging in instead.', 409)
    }

    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS)
    const user = await User.create({
      firstName,
      lastName,
      email: normalizedEmail,
      phone,
      passwordHash,
      role: 'customer',
    })

    const token = signToken(user)
    res.status(201).json({
      ok: true,
      token,
      user: user.toPublic(),
    })
  } catch (error) {
    next(error)
  }
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.body
    const normalizedEmail = email.toLowerCase()

    const user = await User.findOne({ email: normalizedEmail }).select('+passwordHash')
    const valid = user ? await bcrypt.compare(password, user.passwordHash) : false

    // Identical error message for unknown email or wrong password to prevent account enumeration
    if (!user || !valid) {
      throw new AppError('That email and password do not match an account.', 401)
    }

    const token = signToken(user)
    res.json({
      ok: true,
      token,
      user: user.toPublic(),
    })
  } catch (error) {
    next(error)
  }
}

export async function getMe(req, res) {
  res.json({
    ok: true,
    user: req.user.toPublic(),
  })
}

export async function updateProfile(req, res, next) {
  try {
    const allowedFields = ['firstName', 'lastName', 'phone', 'passportNumber', 'nationality']
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        req.user[field] = req.body[field]
      }
    }
    await req.user.save()
    res.json({
      ok: true,
      user: req.user.toPublic(),
    })
  } catch (error) {
    next(error)
  }
}

export async function changePassword(req, res, next) {
  try {
    const { currentPassword, newPassword } = req.body
    const user = await User.findById(req.user._id).select('+passwordHash')
    const valid = await bcrypt.compare(currentPassword, user.passwordHash)
    if (!valid) {
      throw new AppError('Current password is incorrect.', 400)
    }

    user.passwordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS)
    await user.save()

    res.json({ ok: true, message: 'Password updated successfully.' })
  } catch (error) {
    next(error)
  }
}

export async function listUsers(_req, res, next) {
  try {
    const users = await User.find().sort({ createdAt: -1 })
    res.json({
      ok: true,
      users: users.map((u) => u.toPublic()),
    })
  } catch (error) {
    next(error)
  }
}
