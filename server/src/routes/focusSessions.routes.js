import { Router } from 'express'
import {
  createFocusSession,
  deleteFocusSession,
  getFocusSession,
  getFocusSessions,
  updateFocusSession,
} from '../controllers/focusSessions.controller.js'
import { validateJsonObject } from '../middleware/validateJsonObject.js'
import { validateObjectId } from '../middleware/validateObjectId.js'
import { requireAuth } from '../middleware/requireAuth.js'

const router = Router()

router.use(requireAuth)

router
  .route('/')
  .get(getFocusSessions)
  .post(validateJsonObject, createFocusSession)

router
  .route('/:id')
  .all(validateObjectId())
  .get(getFocusSession)
  .put(validateJsonObject, updateFocusSession)
  .patch(validateJsonObject, updateFocusSession)
  .delete(deleteFocusSession)

export default router
