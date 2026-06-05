import { useState, FormEvent, useEffect } from 'react'
import { useNavigate, useLocation, Link } from 'react-router-dom'
import { useAuth } from '../hooks/AuthContext'
import CustomCursor from './CustomCursor'

export default function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { login, isAuthenticated, loading, error, clearError } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [localError, setLocalError] = useState<string | null>(null)
  const justRegistered = (location.state as any)?.registered

  useEffect(() => {
    if (isAuthenticated) navigate('/', { replace: true })
  }, [isAuthenticated, navigate])

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setLocalError(null)
    clearError()

    if (!email.trim()) { setLocalError('Email is required'); return }
    if (!password.trim()) { setLocalError('Password is required'); return }

    try {
      await login(email.trim(), password)
      navigate('/', { replace: true })
    } catch {
      // error handled by context
    }
  }

  const displayError = localError || error

  return (
    <div className="auth-page page-enter">
      <CustomCursor />
      <div className="auth-page-bg" />
      <div className="auth-page-card">
        <Link to="/" className="auth-page-logo">
          Bloom<span className="auth-logo-amp">&</span>Roots
        </Link>
        <h1 className="auth-page-title">Welcome Back</h1>
        <p className="auth-page-subtitle">
          Sign in to access your orders, subscriptions, and more.
        </p>

        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          <div className="auth-field">
            <label htmlFor="login-email">Email</label>
            <input
              id="login-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
              autoFocus
            />
          </div>

          <div className="auth-field">
            <label htmlFor="login-password">Password</label>
            <input
              id="login-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              autoComplete="current-password"
            />
          </div>

          {justRegistered && (
            <div className="auth-success" role="status">
              Account created! Sign in with your credentials.
            </div>
          )}

          {displayError && (
            <div className="auth-error" role="alert">{displayError}</div>
          )}

          <button type="submit" className="btn btn-primary auth-submit" disabled={loading}>
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div className="auth-page-switch">
          <p>
            Don't have an account?{' '}
            <Link to="/register" className="auth-link">Create one</Link>
          </p>
        </div>

        <div className="auth-demo">
          <p>Demo: <strong>demo@bloomroots.com</strong> / <strong>demo123456</strong></p>
          <p>Admin: <strong>admin@bloomroots.com</strong> / <strong>demo123456</strong></p>
        </div>
      </div>
    </div>
  )
}
