import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/AuthContext'
import { apiFetch } from '../hooks/useApi'
import CustomCursor from './CustomCursor'
import Navbar from './Navbar'
import AccountNav from './AccountNav'
import Footer from './Footer'
import BackToTop from './BackToTop'

export default function AccountProfile() {
  const { user, isAuthenticated, login } = useAuth()
  const navigate = useNavigate()
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')

  useEffect(() => {
    if (!isAuthenticated) navigate('/login', { replace: true })
  }, [isAuthenticated, navigate])

  useEffect(() => {
    if (user) {
      setName(user.name || '')
      setPhone(user.phone || '')
    }
  }, [user])

  if (!isAuthenticated) return null

  const handleSave = async () => {
    setSaving(true)
    setMessage('')
    try {
      await apiFetch('/auth/profile', {
        method: 'PUT',
        body: JSON.stringify({ name, phone }),
      })
      setMessage('Profile updated!')
      setEditing(false)
    } catch (err: any) {
      setMessage(err.message || 'Failed to update')
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <CustomCursor />
      <Navbar />
      <div className="auth-page page-enter" style={{ paddingTop: 100 }}>
        <div className="auth-page-bg" />
        <div className="auth-page-card">
          <AccountNav />
          <div className="reveal visible">
            <h1 className="auth-page-title">My Profile</h1>
          </div>
          <div className="auth-form reveal visible" style={{ marginTop: 16 }}>
            <div className="auth-field">
              <label>Name</label>
              {editing ? (
                <input className="auth-input" value={name} onChange={e => setName(e.target.value)} placeholder="Your name" />
              ) : (
                <div className="auth-value">{user?.name}</div>
              )}
            </div>
            <div className="auth-field">
              <label>Email</label>
              <div className="auth-value">{user?.email}</div>
            </div>
            <div className="auth-field">
              <label>Phone</label>
              {editing ? (
                <input className="auth-input" value={phone} onChange={e => setPhone(e.target.value)} placeholder="e.g. 98XXXXXXXX" />
              ) : (
                <div className="auth-value">{user?.phone || '—'}</div>
              )}
            </div>
            <div className="auth-field">
              <label>Role</label>
              <div className="auth-value" style={{ textTransform: 'capitalize' }}>{user?.role}</div>
            </div>
            {message && (
              <div style={{ textAlign: 'center', fontSize: 13, color: message === 'Profile updated!' ? 'var(--g700)' : '#e74c3c', marginTop: 8 }}>
                {message}
              </div>
            )}
            {editing ? (
              <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
                <button className="btn btn-outline-sm" onClick={() => { setEditing(false); setName(user?.name || ''); setPhone(user?.phone || '') }} style={{ flex: 1 }}>
                  Cancel
                </button>
                <button className="btn btn-primary auth-submit" onClick={handleSave} disabled={saving || !name.trim()} style={{ flex: 1 }}>
                  {saving ? 'Saving...' : 'Save'}
                </button>
              </div>
            ) : (
              <button className="btn btn-primary auth-submit" style={{ marginTop: 8 }} onClick={() => setEditing(true)}>
                Edit Profile
              </button>
            )}
            <button className="btn btn-outline-sm" style={{ marginTop: 8, width: '100%' }} onClick={() => navigate('/', { replace: true })}>
              Back to Home
            </button>
          </div>
        </div>
      </div>
      <Footer />
      <BackToTop />
    </>
  )
}
