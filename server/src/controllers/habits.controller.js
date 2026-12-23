import Habit from '../models/Habit.js'
import { pickAllowedFields } from './controllerUtils.js'

const createFields = ['name', 'icon', 'archived', 'archivedAt', 'completionHistory']
const updateFields = ['name', 'icon', 'archived', 'archivedAt', 'completionHistory']

function rejectUnknownFields(response) {
  return response.status(400).json({
    status: 'error',
    message: 'Request contains unsupported fields.',
  })
}

export async function createHabit(request, response) {
  const data = pickAllowedFields(request.body, createFields)
  if (!data) return rejectUnknownFields(response)

  const habit = await Habit.create({ ...data, user: request.user._id })
  response.status(201).json({ data: habit })
}

export async function getHabits(request, response) {
  const habits = await Habit.find({ user: request.user._id }).sort({ createdAt: -1 })
  response.status(200).json({ data: habits })
}

export async function getHabit(request, response) {
  const habit = await Habit.findOne({ _id: request.params.id, user: request.user._id })
  if (!habit) {
    return response.status(404).json({ status: 'error', message: 'Habit not found.' })
  }

  response.status(200).json({ data: habit })
}

export async function updateHabit(request, response) {
  const updates = pickAllowedFields(request.body, updateFields)
  if (!updates) return rejectUnknownFields(response)
  if (Object.keys(updates).length === 0) {
    return response.status(400).json({
      status: 'error',
      message: 'Provide at least one supported field to update.',
    })
  }

  const habit = await Habit.findOne({ _id: request.params.id, user: request.user._id })
  if (!habit) {
    return response.status(404).json({ status: 'error', message: 'Habit not found.' })
  }

  habit.set(updates)
  await habit.save()
  response.status(200).json({ data: habit })
}

export async function deleteHabit(request, response) {
  const habit = await Habit.findOneAndDelete({
    _id: request.params.id,
    user: request.user._id,
  })
  if (!habit) {
    return response.status(404).json({ status: 'error', message: 'Habit not found.' })
  }

  response.status(200).json({ message: 'Habit deleted.' })
}
