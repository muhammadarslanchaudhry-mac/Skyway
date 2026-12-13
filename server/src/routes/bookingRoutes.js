import { Router } from 'express'
import {
  createBooking,
  listBookings,
  getBookingById,
  updateBooking,
  cancelBooking,
} from '../controllers/bookingController.js'
import { authenticate } from '../middleware/auth.js'
import { validateBody } from '../middleware/validate.js'
import { bookingCreateSchema, bookingUpdateSchema } from '../utils/validation.js'

const router = Router()

router.use(authenticate)
router.get('/', listBookings)
router.post('/', validateBody(bookingCreateSchema), createBooking)
router.get('/:id', getBookingById)
router.patch('/:id', validateBody(bookingUpdateSchema), updateBooking)
router.delete('/:id', cancelBooking)

export default router
