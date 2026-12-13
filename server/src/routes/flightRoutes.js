import { Router } from 'express'
import {
  listFlights,
  getFlightById,
  createFlight,
  updateFlight,
  deleteFlight,
} from '../controllers/flightController.js'
import { listFlightReviews, createReview } from '../controllers/reviewController.js'
import { authenticate, authorize } from '../middleware/auth.js'
import { validateBody } from '../middleware/validate.js'
import {
  flightCreateSchema,
  flightUpdateSchema,
  reviewCreateSchema,
} from '../utils/validation.js'

const router = Router()

router.get('/', listFlights)
router.get('/:id', getFlightById)
router.post('/', authenticate, authorize('admin'), validateBody(flightCreateSchema), createFlight)
router.patch('/:id', authenticate, authorize('admin'), validateBody(flightUpdateSchema), updateFlight)
router.delete('/:id', authenticate, authorize('admin'), deleteFlight)

// Nested flight reviews
router.get('/:flightId/reviews', listFlightReviews)
router.post('/:flightId/reviews', authenticate, validateBody(reviewCreateSchema), createReview)

export default router
