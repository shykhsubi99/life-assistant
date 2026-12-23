import bcrypt from 'bcryptjs'
import User from '../models/User.js'
import { assertTokenConfiguration, issueAccessToken } from '../utils/accessTokens.js'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PASSWORD_ROUNDS = 12

function rejectInvalidInput(response, message) {
  return response.status(400).json({ status: 'error', message })
}

function hasOnlyFields(body, fields) {
  return Object.keys(body).every((field) => fields.includes(field))
}

function isValidPassword(password) {
  return (
    typeof password === 'string' &&
    Buffer.byteLength(password, 'utf8') >= 8 &&
    Buffer.byteLength(password, 'utf8') <= 72
  )
}

function publicUser(user) {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    timeZone: user.timeZone,
    preferences: user.preferences,
  }
}

function invalidCredentials(response) {
  return response.status(401).json({
    status: 'error',
    message: 'Invalid email or password.',
  })
}

export async function register(request, response) {
  const { name, email, password } = request.body
  if (!hasOnlyFields(request.body, ['name', 'email', 'password'])) {
    return rejectInvalidInput(response, 'Request contains unsupported fields.')
  }

  const normalizedName = typeof name === 'string' ? name.trim() : ''
  const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : ''

  if (!normalizedName || normalizedName.length > 100) {
    return rejectInvalidInput(response, 'Name must be between 1 and 100 characters.')
  }
  if (normalizedEmail.length > 254 || !EMAIL_PATTERN.test(normalizedEmail)) {
    return rejectInvalidInput(response, 'Enter a valid email address.')
  }
  if (!isValidPassword(password)) {
    return rejectInvalidInput(response, 'Password must be 8 to 72 bytes long.')
  }

  assertTokenConfiguration()
  const passwordHash = await bcrypt.hash(password, PASSWORD_ROUNDS)
  const user = await User.create({
    name: normalizedName,
    email: normalizedEmail,
    passwordHash,
  })

  response.status(201).json({
    accessToken: issueAccessToken(user._id),
    user: publicUser(user),
  })
}

export async function login(request, response) {
  const { email, password } = request.body
  if (!hasOnlyFields(request.body, ['email', 'password'])) {
    return rejectInvalidInput(response, 'Request contains unsupported fields.')
  }

  const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : ''
  if (normalizedEmail.length > 254 || !EMAIL_PATTERN.test(normalizedEmail)) {
    return invalidCredentials(response)
  }
  if (!isValidPassword(password)) {
    return invalidCredentials(response)
  }

  assertTokenConfiguration()
  const user = await User.findOne({ email: normalizedEmail }).select('+passwordHash')
  let passwordMatches = false
  if (user?.passwordHash) {
    passwordMatches = await bcrypt.compare(password, user.passwordHash)
  } else {
    await bcrypt.hash(password, PASSWORD_ROUNDS)
  }

  if (!user || !passwordMatches) {
    return invalidCredentials(response)
  }

  response.status(200).json({
    accessToken: issueAccessToken(user._id),
    user: publicUser(user),
  })
}

export function getCurrentUser(request, response) {
  response.status(200).json({ user: publicUser(request.user) })
}
