import FocusSession from '../models/FocusSession.js'
import { pickAllowedFields } from './controllerUtils.js'

const createFields = [
  'mode',
  'startedAt',
  'completedAt',
  'durationMinutes',
  'sessionNumber',
]
const updateFields = ['mode', 'startedAt', 'completedAt', 'durationMinutes', 'sessionNumber']

function rejectUnknownFields(response) {
  return response.status(400).json({
    status: 'error',
    message: 'Request contains unsupported fields.',
  })
}

export async function createFocusSession(request, response) {
  const data = pickAllowedFields(request.body, createFields)
  if (!data) return rejectUnknownFields(response)

  const focusSession = await FocusSession.create({ ...data, user: request.user._id })
  response.status(201).json({ data: focusSession })
}

export async function getFocusSessions(request, response) {
  const focusSessions = await FocusSession.find({ user: request.user._id }).sort({
    completedAt: -1,
  })
  response.status(200).json({ data: focusSessions })
}

export async function getFocusSession(request, response) {
  const focusSession = await FocusSession.findOne({
    _id: request.params.id,
    user: request.user._id,
  })
  if (!focusSession) {
    return response.status(404).json({
      status: 'error',
      message: 'Focus session not found.',
    })
  }

  response.status(200).json({ data: focusSession })
}

export async function updateFocusSession(request, response) {
  const updates = pickAllowedFields(request.body, updateFields)
  if (!updates) return rejectUnknownFields(response)
  if (Object.keys(updates).length === 0) {
    return response.status(400).json({
      status: 'error',
      message: 'Provide at least one supported field to update.',
    })
  }

  const focusSession = await FocusSession.findOne({
    _id: request.params.id,
    user: request.user._id,
  })
  if (!focusSession) {
    return response.status(404).json({
      status: 'error',
      message: 'Focus session not found.',
    })
  }

  focusSession.set(updates)
  await focusSession.save()
  response.status(200).json({ data: focusSession })
}

export async function deleteFocusSession(request, response) {
  const focusSession = await FocusSession.findOneAndDelete({
    _id: request.params.id,
    user: request.user._id,
  })
  if (!focusSession) {
    return response.status(404).json({
      status: 'error',
      message: 'Focus session not found.',
    })
  }

  response.status(200).json({ message: 'Focus session deleted.' })
}
