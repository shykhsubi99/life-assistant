const configuredApiBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim()

export const API_BASE_URL = (
  configuredApiBaseUrl || 'http://localhost:5000/api'
).replace(/\/+$/, '')

export const AUTH_EXPIRED_EVENT = 'life-assistant:auth-expired'

let accessToken = null

export class ApiError extends Error {
  constructor(message, status = 0, payload = null) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.payload = payload
  }
}

export function setAccessToken(token) {
  if (typeof token !== 'string' || token.length === 0) {
    throw new TypeError('Access token must be a non-empty string.')
  }

  accessToken = token
}

export function clearAccessToken() {
  accessToken = null
}

export function hasAccessToken() {
  return accessToken !== null
}

export async function apiRequest(
  path,
  { method = 'GET', body, auth = true, signal } = {}
) {
  const headers = new Headers({ Accept: 'application/json' })
  const requestToken = auth ? accessToken : null

  if (body !== undefined) {
    headers.set('Content-Type', 'application/json')
  }
  if (requestToken) {
    headers.set('Authorization', `Bearer ${requestToken}`)
  }

  let response
  try {
    const requestPath = path.startsWith('/') ? path : `/${path}`
    response = await fetch(`${API_BASE_URL}${requestPath}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
    })
  } catch (error) {
    if (error.name === 'AbortError') throw error
    throw new ApiError('Unable to reach the Life Assistant API.')
  }

  const contentType = response.headers.get('content-type') || ''
  let payload = null
  if (contentType.includes('json')) {
    try {
      payload = await response.json()
    } catch {
      if (response.ok) {
        throw new ApiError('The API returned an invalid response.', response.status)
      }
    }
  }

  if (!response.ok) {
    if (response.status === 401 && requestToken) {
      clearAccessToken()
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event(AUTH_EXPIRED_EVENT))
      }
    }

    throw new ApiError(
      payload?.message || `API request failed with status ${response.status}.`,
      response.status,
      payload
    )
  }

  return payload
}
