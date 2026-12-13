import jwt from 'jsonwebtoken'
import { env } from '../config/env.js'
import { User } from '../models/User.js'
import { AppError } from '../utils/AppError.js'

export function signToken(user) {
  return jwt.sign(
    {
      sub: user._id.toString(),
      email: user.email,
      role: user.role,
    },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn },
  )
}

export async function authenticate(req, _res, next) {
  try {
    const header = req.headers.authorization
    if (!header || !header.startsWith('Bearer ')) {
      throw new AppError('Authentication required. Please log in.', 401)
    }

    const token = header.slice(7).trim()
    let payload
    try {
      payload = jwt.verify(token, env.jwtSecret)
    } catch {
      throw new AppError('Invalid or expired session token. Please log in again.', 401)
    }

    const user = await User.findById(payload.sub)
    if (!user) {
      throw new AppError('User account no longer exists.', 401)
    }

    req.user = user
    next()
  } catch (error) {
    next(error)
  }
}

export function authorize(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new AppError('Authentication required.', 401))
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(new AppError('You do not have permission to perform this action.', 403))
    }
    return next()
  }
}
