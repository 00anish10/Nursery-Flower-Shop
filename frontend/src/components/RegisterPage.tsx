import { useState, FormEvent, useEffect } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../hooks/AuthContext'
import CustomCursor from './CustomCursor'

export default function RegisterPage() {
  const navigate = useNavigate()
  const { register, isAuthenticated, loading, error, clearError } = useAuth()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [localError, setLocalError] = useState<string | null>(null)

  useEffect(() => {
    if (isAuthenticated) navigate('/', { replace: true })
  }, [isAuthenticated, navigate])

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setLocalError(null)
    clearError()

    if (!name.trim()) { setLocalError('Full name is required'); return }
    if (!email.trim()) { setLocalError('Email is required'); return }
    if (!password.trim()) { setLocalError('Password is required'); return }
    if (password.length < 6) { setLocalError('Password must be at least 6 characters'); return }
    if (password !== confirmPassword) { setLocalError('Passwords do not match'); return }

    try {
      await register(name.trim(), email.trim(), password)
      navigate('/login', { replace: true, state: { registered: true } })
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
        <h1 className="auth-page-title">Join the Garden</h1>
        <p className="auth-page-subtitle">
          Create an account to start your plant journey.
        </p>

        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          <div className="auth-field">
            <label htmlFor="reg-name">Full Name</label>
            <input
              id="reg-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your full name"
              autoComplete="name"
              autoFocus
            />
          </div>

          <div className="auth-field">
            <label htmlFor="reg-email">Email</label>
            <input
              id="reg-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
            />
          </div>

          <div className="auth-field">
            <label htmlFor="reg-password">Password</label>
            <input
              id="reg-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 6 characters"
              autoComplete="new-password"
            />
          </div>

          <div className="auth-field">
            <label htmlFor="reg-confirm">Confirm Password</label>
            <input
              id="reg-confirm"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Repeat your password"
              autoComplete="new-password"
            />
          </div>

          {displayError && (
            <div className="auth-error" role="alert">{displayError}</div>
          )}

          <button type="submit" className="btn btn-primary auth-submit" disabled={loading}>
            {loading ? 'Creating account...' : 'Create Account'}
          </button>
        </form>

        <div className="auth-page-switch">
          <p>
            Already have an account?{' '}
            <Link to="/login" className="auth-link">Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  )
}
