import { useCallback, useEffect, useState } from 'react'
import App from '../App.jsx'
import '../Auth.css'
import { useAuth } from '../context/useAuth.js'
import { openUserStore } from '../services/userData.js'

// One load per account, so React Strict Mode cannot run a migration twice.
let pending = null

function loadStore(user) {
  if (pending?.id !== user.id) pending = { id: user.id, promise: openUserStore(user) }
  return pending.promise
}

function UserWorkspace() {
  const { user, logout } = useAuth()
  const [store, setStore] = useState(null)
  const [loadFailed, setLoadFailed] = useState(false)
  const [saveFailed, setSaveFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let active = true
    loadStore(user).then(
      (opened) => active && setStore(opened),
      (error) => {
        console.error('Unable to load data:', error.code || error.message)
        pending = null
        if (active) setLoadFailed(true)
      }
    )
    return () => {
      active = false
    }
  }, [user, attempt])

  // Forget the cached load on sign-out so the next sign-in reads fresh data.
  const signOut = useCallback(async () => {
    await logout()
    pending = null
  }, [logout])

  const save = useCallback(
    (data) =>
      store.save(data).then(
        () => setSaveFailed(false),
        (error) => {
          console.error('Unable to save data:', error.code || error.message)
          setSaveFailed(true)
        }
      ),
    [store]
  )

  if (loadFailed) {
    return (
      <main className="auth-page">
        <section className="auth-card">
          <p className="auth-error" role="alert">
            Unable to load your data. Check your connection and try again.
          </p>
          <button
            className="auth-submit"
            type="button"
            onClick={() => {
              setLoadFailed(false)
              setAttempt((current) => current + 1)
            }}
          >
            Try again
          </button>
          <p className="auth-switch">
            <button type="button" onClick={signOut}>Log out</button>
          </p>
        </section>
      </main>
    )
  }

  if (!store) {
    return (
      <main className="auth-page">
        <p className="auth-loading" role="status">Loading your data…</p>
      </main>
    )
  }

  return (
    <>
      <App
        initialData={store.data}
        onDataChange={save}
        onClearData={store.clearBrowserCopy}
        onLogout={signOut}
      />
      {saveFailed && (
        <p
          className="auth-error"
          role="alert"
          style={{ position: 'fixed', right: 16, bottom: 16, zIndex: 100, margin: 0 }}
        >
          Your latest change was not saved online. Check your connection.
        </p>
      )}
    </>
  )
}

export default UserWorkspace
