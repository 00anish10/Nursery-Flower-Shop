import { useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/AuthContext'
import CustomCursor from './CustomCursor'

export default function AccountProfile() {
  const { user, isAuthenticated } = useAuth()
  const navigate = useNavigate()

  if (!isAuthenticated) {
    navigate('/login', { replace: true })
    return null
  }

  return (
    <div className="auth-page">
      <CustomCursor />
      <div className="auth-page-bg" />
      <div className="auth-page-card">
        <h1 className="auth-page-title">My Profile</h1>
        <div className="auth-form" style={{ marginTop: 16 }}>
          <div className="auth-field">
            <label>Name</label>
            <div style={{ padding: '14px 16px', background: 'var(--fog)', borderRadius: 12, fontSize: 15 }}>{user?.name}</div>
          </div>
          <div className="auth-field">
            <label>Email</label>
            <div style={{ padding: '14px 16px', background: 'var(--fog)', borderRadius: 12, fontSize: 15 }}>{user?.email}</div>
          </div>
          <div className="auth-field">
            <label>Role</label>
            <div style={{ padding: '14px 16px', background: 'var(--fog)', borderRadius: 12, fontSize: 15, textTransform: 'capitalize' }}>{user?.role}</div>
          </div>
          <button className="btn btn-primary auth-submit" style={{ marginTop: 8 }} onClick={() => navigate('/', { replace: true })}>
            Back to Home
          </button>
        </div>
      </div>
    </div>
  )
}
