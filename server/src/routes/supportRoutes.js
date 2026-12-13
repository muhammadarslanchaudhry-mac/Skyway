import { Router } from 'express'
import { getMessages, listRooms } from '../controllers/supportController.js'
import { authenticate, authorize } from '../middleware/auth.js'

const router = Router()

router.get('/messages', authenticate, getMessages)
router.get('/rooms', authenticate, authorize('admin'), listRooms)

export default router
