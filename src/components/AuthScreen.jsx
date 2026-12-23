import { useState } from 'react'
import { useAuth } from '../context/useAuth.js'
import '../Auth.css'

function AuthScreen() {
  const { clearError, error: authError, login, register, status } = useAuth()
  const [mode, setMode] = useState('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [formError, setFormError] = useState('')
  const isRegistering = mode === 'register'
  const isSubmitting = status === 'authenticating'

  function changeMode(nextMode) {
    setMode(nextMode)
    setFormError('')
    clearError()
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setFormError('')
    clearError()

    try {
      if (isRegistering) {
        await register({ name: name.trim(), email: email.trim(), password })
      } else {
        await login({ email: email.trim(), password })
      }
    } catch (error) {
      setFormError(error.message || 'Unable to authenticate. Please try again.')
    }
  }

  const errorMessage = formError || authError?.message

  return (
    <main className="auth-page">
      <section className="auth-card" aria-labelledby="auth-title">
        <div className="auth-brand">
          <div className="brand-icon" aria-hidden="true">✦</div>
          <span>Life Assistant</span>
        </div>

        <h1 id="auth-title">{isRegistering ? 'Create your account' : 'Welcome back'}</h1>
        <p className="auth-description">
          {isRegistering
            ? 'Create an account to continue to your personal workspace.'
            : 'Sign in to continue to your personal workspace.'}
        </p>

        <form className="auth-form" onSubmit={handleSubmit}>
          {isRegistering && (
            <label className="auth-field">
              <span>Name</span>
              <input
                autoComplete="name"
                maxLength={100}
                name="name"
                onChange={(event) => setName(event.target.value)}
                required
                value={name}
              />
            </label>
          )}

          <label className="auth-field">
            <span>Email</span>
            <input
              autoComplete="email"
              name="email"
              onChange={(event) => setEmail(event.target.value)}
              required
              type="email"
              value={email}
            />
          </label>

          <label className="auth-field">
            <span>Password</span>
            <input
              autoComplete={isRegistering ? 'new-password' : 'current-password'}
              maxLength={72}
              minLength={isRegistering ? 8 : undefined}
              name="password"
              onChange={(event) => setPassword(event.target.value)}
              required
              type="password"
              value={password}
            />
          </label>

          {errorMessage && (
            <p className="auth-error" role="alert">
              {errorMessage}
            </p>
          )}

          <button className="auth-submit" disabled={isSubmitting} type="submit">
            {isSubmitting
              ? isRegistering ? 'Creating account…' : 'Signing in…'
              : isRegistering ? 'Create account' : 'Sign in'}
          </button>
        </form>

        <p className="auth-switch">
          {isRegistering ? 'Already have an account?' : 'New to Life Assistant?'}
          <button
            onClick={() => changeMode(isRegistering ? 'login' : 'register')}
            type="button"
          >
            {isRegistering ? 'Sign in' : 'Create account'}
          </button>
        </p>
      </section>
    </main>
  )
}

export default AuthScreen
