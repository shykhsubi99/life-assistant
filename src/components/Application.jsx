import App from '../App.jsx'
import AuthScreen from './AuthScreen.jsx'
import { useAuth } from '../context/useAuth.js'

function Application() {
  const { status } = useAuth()

  if (status === 'checking') {
    return (
      <main className="auth-page">
        <p className="auth-loading" role="status">Checking your session…</p>
      </main>
    )
  }

  return status === 'authenticated' ? <App /> : <AuthScreen />
}

export default Application
