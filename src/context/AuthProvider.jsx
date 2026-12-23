import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  ApiError,
  AUTH_EXPIRED_EVENT,
  clearAccessToken,
  hasAccessToken,
  setAccessToken,
} from '../services/apiClient.js'
import { authService } from '../services/authService.js'
import { AuthContext } from './authContext.js'

async function requestCurrentUser() {
  const response = await authService.getCurrentUser()
  if (!response?.user) {
    throw new ApiError('The API did not return an authenticated user.', 502)
  }
  return response.user
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [status, setStatus] = useState(() =>
    hasAccessToken() ? 'checking' : 'unauthenticated'
  )
  const [error, setError] = useState(null)

  const logout = useCallback(() => {
    clearAccessToken()
    setUser(null)
    setStatus('unauthenticated')
    setError(null)
  }, [])

  const clearError = useCallback(() => setError(null), [])

  const validateSession = useCallback(async () => {
    if (!hasAccessToken()) return null

    try {
      const currentUser = await requestCurrentUser()
      setUser(currentUser)
      setStatus('authenticated')
      setError(null)
      return currentUser
    } catch (validationError) {
      logout()
      setError(validationError)
      return null
    }
  }, [logout])

  const establishSession = useCallback(async (authenticate) => {
    setStatus('authenticating')
    setError(null)

    try {
      const response = await authenticate()
      if (!response?.accessToken) {
        throw new ApiError('The API did not return an access token.', 502)
      }

      setAccessToken(response.accessToken)
      const currentUser = await requestCurrentUser()
      setUser(currentUser)
      setStatus('authenticated')
      return currentUser
    } catch (authenticationError) {
      logout()
      setError(authenticationError)
      throw authenticationError
    }
  }, [logout])

  const register = useCallback(
    (credentials) => establishSession(() => authService.register(credentials)),
    [establishSession]
  )

  const login = useCallback(
    (credentials) => establishSession(() => authService.login(credentials)),
    [establishSession]
  )

  useEffect(() => {
    if (!hasAccessToken()) return undefined

    let active = true
    requestCurrentUser().then(
      (currentUser) => {
        if (!active) return
        setUser(currentUser)
        setStatus('authenticated')
      },
      (validationError) => {
        if (!active) return
        logout()
        setError(validationError)
      }
    )

    return () => {
      active = false
    }
  }, [logout])

  useEffect(() => {
    function handleExpiredSession() {
      logout()
      setError(new ApiError('Your session has expired. Please sign in again.', 401))
    }

    window.addEventListener(AUTH_EXPIRED_EVENT, handleExpiredSession)
    return () => window.removeEventListener(AUTH_EXPIRED_EVENT, handleExpiredSession)
  }, [logout])

  const value = useMemo(
    () => ({ user, status, error, register, login, logout, validateSession, clearError }),
    [user, status, error, register, login, logout, validateSession, clearError]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
