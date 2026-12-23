import { Router } from 'express'
import { getCurrentUser, login, register } from '../controllers/auth.controller.js'
import { requireAuth } from '../middleware/requireAuth.js'
import { validateJsonObject } from '../middleware/validateJsonObject.js'

const router = Router()

router.post('/register', validateJsonObject, register)
router.post('/login', validateJsonObject, login)
router.get('/me', requireAuth, getCurrentUser)

export default router
