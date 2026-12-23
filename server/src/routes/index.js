import { Router } from 'express'
import authRoutes from './auth.routes.js'
import focusSessionRoutes from './focusSessions.routes.js'
import habitRoutes from './habits.routes.js'
import healthRoutes from './health.routes.js'
import taskRoutes from './tasks.routes.js'

const router = Router()

router.use('/health', healthRoutes)
router.use('/auth', authRoutes)
router.use('/habits', habitRoutes)
router.use('/tasks', taskRoutes)
router.use('/focus-sessions', focusSessionRoutes)

export default router
