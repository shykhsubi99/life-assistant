import AuthScreen from './AuthScreen.jsx'
import UserWorkspace from './UserWorkspace.jsx'
import { useAuth } from '../context/useAuth.js'

function Application() {
  const { status, user } = useAuth()

  if (status === 'checking') {
    return (
      <main className="auth-page">
        <p className="auth-loading" role="status">Checking your session…</p>
      </main>
    )
  }

  return status === 'authenticated' ? <UserWorkspace key={user.id} /> : <AuthScreen />
}

export default Application
