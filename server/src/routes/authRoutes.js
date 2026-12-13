import { Router } from 'express'
import rateLimit from 'express-rate-limit'
import {
  register,
  login,
  getMe,
  updateProfile,
  changePassword,
  listUsers,
} from '../controllers/authController.js'
import { authenticate, authorize } from '../middleware/auth.js'
import { validateBody } from '../middleware/validate.js'
import {
  registerSchema,
  loginSchema,
  profileUpdateSchema,
  passwordChangeSchema,
} from '../utils/validation.js'

const router = Router()

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === 'test',
  message: { ok: false, error: 'Too many authentication attempts. Please try again later.' },
})

router.post('/register', authLimiter, validateBody(registerSchema), register)
router.post('/login', authLimiter, validateBody(loginSchema), login)
router.get('/me', authenticate, getMe)
router.patch('/me', authenticate, validateBody(profileUpdateSchema), updateProfile)
router.patch('/password', authenticate, validateBody(passwordChangeSchema), changePassword)
router.get('/users', authenticate, authorize('admin'), listUsers)

export default router
