import { Router } from 'express'
import {
  createHabit,
  deleteHabit,
  getHabit,
  getHabits,
  updateHabit,
} from '../controllers/habits.controller.js'
import { validateJsonObject } from '../middleware/validateJsonObject.js'
import { validateObjectId } from '../middleware/validateObjectId.js'
import { requireAuth } from '../middleware/requireAuth.js'

const router = Router()

router.use(requireAuth)

router
  .route('/')
  .get(getHabits)
  .post(validateJsonObject, createHabit)

router
  .route('/:id')
  .all(validateObjectId())
  .get(getHabit)
  .put(validateJsonObject, updateHabit)
  .patch(validateJsonObject, updateHabit)
  .delete(deleteHabit)

export default router
