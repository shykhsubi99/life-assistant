import jwt from 'jsonwebtoken'

const TOKEN_ISSUER = 'life-assistant-api'
const TOKEN_AUDIENCE = 'life-assistant-api'

function getSecret() {
  const secret = process.env.JWT_SECRET
  if (!secret || Buffer.byteLength(secret, 'utf8') < 32) {
    const error = new Error('JWT_SECRET_CONFIG_INVALID')
    error.code = 'JWT_SECRET_CONFIG_INVALID'
    throw error
  }

  return secret
}

export function assertTokenConfiguration() {
  getSecret()
}

export function issueAccessToken(userId) {
  return jwt.sign(
    {},
    getSecret(),
    {
      algorithm: 'HS256',
      audience: TOKEN_AUDIENCE,
      expiresIn: '15m',
      issuer: TOKEN_ISSUER,
      subject: String(userId),
    }
  )
}

export function verifyAccessToken(token) {
  return jwt.verify(token, getSecret(), {
    algorithms: ['HS256'],
    audience: TOKEN_AUDIENCE,
    issuer: TOKEN_ISSUER,
  })
}
