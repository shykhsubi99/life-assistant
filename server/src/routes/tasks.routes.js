import { Router } from 'express'
import {
  createTask,
  deleteTask,
  getTask,
  getTasks,
  updateTask,
} from '../controllers/tasks.controller.js'
import { validateJsonObject } from '../middleware/validateJsonObject.js'
import { validateObjectId } from '../middleware/validateObjectId.js'
import { requireAuth } from '../middleware/requireAuth.js'

const router = Router()

router.use(requireAuth)

router
  .route('/')
  .get(getTasks)
  .post(validateJsonObject, createTask)

router
  .route('/:id')
  .all(validateObjectId())
  .get(getTask)
  .put(validateJsonObject, updateTask)
  .patch(validateJsonObject, updateTask)
  .delete(deleteTask)

export default router
