import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from 'firebase/auth'
import { waitForPendingWrites } from 'firebase/firestore'
import { auth, db, isFirebaseConfigured } from '../services/firebase.js'
import { AuthContext } from './authContext.js'

const errorMessages = {
  'auth/email-already-in-use': 'An account with this email already exists. Please sign in.',
  'auth/invalid-credential': 'Invalid email or password.',
  'auth/invalid-email': 'Enter a valid email address.',
  'auth/network-request-failed': 'Network problem. Check your internet connection.',
  'auth/operation-not-allowed': 'Email/password sign-in is not enabled in Firebase.',
  'auth/too-many-requests': 'Too many attempts. Please wait and try again.',
  'auth/weak-password': 'Choose a stronger password (at least 8 characters).',
  'auth/unauthorized-domain': 'This website is not an authorized domain in Firebase.',
}

const toError = (error) =>
  new Error(errorMessages[error.code] || `Unable to authenticate (${error.code || 'unknown'}).`)

const toUser = (account) => ({
  id: account.uid,
  name: account.displayName || '',
  email: account.email,
})

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [status, setStatus] = useState(isFirebaseConfigured ? 'checking' : 'unauthenticated')
  const [error, setError] = useState(
    isFirebaseConfigured ? null : new Error('Firebase is not configured. See docs/FIREBASE_SETUP.md.')
  )
  // Keeps the listener quiet until a new account has its display name.
  const authenticating = useRef(false)

  const showAccount = useCallback((account) => {
    setUser(account ? toUser(account) : null)
    setStatus(account ? 'authenticated' : 'unauthenticated')
  }, [])

  useEffect(() => {
    if (!auth) return undefined
    return onAuthStateChanged(auth, (account) => {
      if (!authenticating.current) showAccount(account)
    })
  }, [showAccount])

  const establishSession = useCallback(
    async (authenticate) => {
      if (!auth) return
      authenticating.current = true
      setStatus('authenticating')
      setError(null)
      try {
        await authenticate()
        showAccount(auth.currentUser)
      } catch (authenticationError) {
        showAccount(auth.currentUser)
        throw toError(authenticationError)
      } finally {
        authenticating.current = false
      }
    },
    [showAccount]
  )

  const register = useCallback(
    ({ name, email, password }) =>
      establishSession(async () => {
        const { user: account } = await createUserWithEmailAndPassword(auth, email, password)
        await updateProfile(account, { displayName: name })
      }),
    [establishSession]
  )

  const login = useCallback(
    ({ email, password }) =>
      establishSession(() => signInWithEmailAndPassword(auth, email, password)),
    [establishSession]
  )

  const logout = useCallback(async () => {
    if (!auth) return
    // Give unsent changes a moment to reach the server before signing out.
    await Promise.race([
      waitForPendingWrites(db),
      new Promise((resolve) => setTimeout(resolve, 3000)),
    ])
    await signOut(auth)
  }, [])

  const clearError = useCallback(() => {
    if (isFirebaseConfigured) setError(null)
  }, [])

  const value = useMemo(
    () => ({ user, status, error, register, login, logout, clearError }),
    [user, status, error, register, login, logout, clearError]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
