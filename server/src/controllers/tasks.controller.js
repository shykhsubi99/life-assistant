import Task from '../models/Task.js'
import { pickAllowedFields } from './controllerUtils.js'

const createFields = [
  'title',
  'description',
  'priority',
  'dueDate',
  'done',
  'completedAt',
]
const updateFields = ['title', 'description', 'priority', 'dueDate', 'done', 'completedAt']

function rejectUnknownFields(response) {
  return response.status(400).json({
    status: 'error',
    message: 'Request contains unsupported fields.',
  })
}

export async function createTask(request, response) {
  const data = pickAllowedFields(request.body, createFields)
  if (!data) return rejectUnknownFields(response)

  const task = await Task.create({ ...data, user: request.user._id })
  response.status(201).json({ data: task })
}

export async function getTasks(request, response) {
  const tasks = await Task.find({ user: request.user._id }).sort({ createdAt: -1 })
  response.status(200).json({ data: tasks })
}

export async function getTask(request, response) {
  const task = await Task.findOne({ _id: request.params.id, user: request.user._id })
  if (!task) {
    return response.status(404).json({ status: 'error', message: 'Task not found.' })
  }

  response.status(200).json({ data: task })
}

export async function updateTask(request, response) {
  const updates = pickAllowedFields(request.body, updateFields)
  if (!updates) return rejectUnknownFields(response)
  if (Object.keys(updates).length === 0) {
    return response.status(400).json({
      status: 'error',
      message: 'Provide at least one supported field to update.',
    })
  }

  const task = await Task.findOne({ _id: request.params.id, user: request.user._id })
  if (!task) {
    return response.status(404).json({ status: 'error', message: 'Task not found.' })
  }

  task.set(updates)
  await task.save()
  response.status(200).json({ data: task })
}

export async function deleteTask(request, response) {
  const task = await Task.findOneAndDelete({
    _id: request.params.id,
    user: request.user._id,
  })
  if (!task) {
    return response.status(404).json({ status: 'error', message: 'Task not found.' })
  }

  response.status(200).json({ message: 'Task deleted.' })
}
