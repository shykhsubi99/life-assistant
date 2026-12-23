import mongoose from 'mongoose'
import User from '../models/User.js'
import { verifyAccessToken } from '../utils/accessTokens.js'

function rejectAuthentication(response) {
  return response.status(401).json({
    status: 'error',
    message: 'Authentication required.',
  })
}

export async function requireAuth(request, response, next) {
  const authorization = request.get('authorization') || ''
  const match = authorization.match(/^Bearer\s+([^\s]+)$/i)
  if (!match) {
    return rejectAuthentication(response)
  }

  let claims
  try {
    claims = verifyAccessToken(match[1])
  } catch (error) {
    if (error.code === 'JWT_SECRET_CONFIG_INVALID') {
      return next(error)
    }
    return rejectAuthentication(response)
  }

  if (!mongoose.isObjectIdOrHexString(claims.sub)) {
    return rejectAuthentication(response)
  }

  const user = await User.findById(claims.sub)
  if (!user) {
    return rejectAuthentication(response)
  }

  request.user = user
  next()
}
