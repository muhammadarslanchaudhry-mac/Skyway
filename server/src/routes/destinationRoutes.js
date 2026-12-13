import { Router } from 'express'
import {
  listDestinations,
  getDestination,
  createDestination,
  updateDestination,
  deleteDestination,
} from '../controllers/destinationController.js'
import { authenticate, authorize } from '../middleware/auth.js'
import { validateBody } from '../middleware/validate.js'
import { destinationCreateSchema, destinationUpdateSchema } from '../utils/validation.js'

const router = Router()

router.get('/', listDestinations)
router.get('/:id', getDestination)
router.post('/', authenticate, authorize('admin'), validateBody(destinationCreateSchema), createDestination)
router.patch('/:id', authenticate, authorize('admin'), validateBody(destinationUpdateSchema), updateDestination)
router.delete('/:id', authenticate, authorize('admin'), deleteDestination)

export default router
