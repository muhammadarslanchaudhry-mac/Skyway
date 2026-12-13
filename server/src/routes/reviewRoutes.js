import { Router } from 'express'
import { updateReview, deleteReview } from '../controllers/reviewController.js'
import { authenticate } from '../middleware/auth.js'
import { validateBody } from '../middleware/validate.js'
import { reviewUpdateSchema } from '../utils/validation.js'

const router = Router()

router.patch('/:id', authenticate, validateBody(reviewUpdateSchema), updateReview)
router.delete('/:id', authenticate, deleteReview)

export default router
