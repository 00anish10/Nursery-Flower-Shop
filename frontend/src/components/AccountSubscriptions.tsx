import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/AuthContext'
import { apiFetch } from '../hooks/useApi'
import CustomCursor from './CustomCursor'
import Navbar from './Navbar'
import AccountNav from './AccountNav'
import Footer from './Footer'
import BackToTop from './BackToTop'

interface Notification {
  text: string
  type: 'success' | 'error'
}

export default function AccountSubscriptions() {
  const { isAuthenticated } = useAuth()
  const navigate = useNavigate()
  const [subs, setSubs] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [cancellingId, setCancellingId] = useState<number | null>(null)
  const [notification, setNotification] = useState<Notification | null>(null)

  const fetchSubs = () => {
    apiFetch<any[]>('/subscriptions/my')
      .then(setSubs)
      .catch(() => {})
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    if (!isAuthenticated) { navigate('/login', { replace: true }); return }
    fetchSubs()
  }, [isAuthenticated, navigate])

  const handleCancel = async (id: number) => {
    if (!confirm('Cancel this subscription?')) return
    setCancellingId(id)
    setNotification(null)
    try {
      await apiFetch('/subscriptions/cancel', {
        method: 'POST',
        body: JSON.stringify({ subscription_id: id }),
      })
      setNotification({ text: 'Subscription cancelled.', type: 'success' })
      fetchSubs()
    } catch (err: any) {
      setNotification({ text: err.message || 'Failed to cancel subscription.', type: 'error' })
    } finally {
      setCancellingId(null)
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
          <h1 className="auth-page-title">My Subscriptions</h1>
          {notification && (
            <div className={`cart-notification cart-notification--${notification.type}`} style={{ marginBottom: 12 }}>
              {notification.text}
            </div>
          )}
          {loading ? (
            <p style={{ textAlign: 'center', marginTop: 24, color: 'var(--g500)' }}>Loading...</p>
          ) : subs.length === 0 ? (
            <div className="empty-state" style={{ marginTop: 24 }}>
              <span className="empty-icon">📦</span>
              <p>No subscriptions yet.</p>
            </div>
          ) : (
            <div style={{ marginTop: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
              {subs.map((s) => (
                <div key={s.id} className="reveal visible" style={{ padding: 16, background: 'var(--fog)', borderRadius: 12 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                    <div style={{ fontWeight: 700, fontSize: 16 }}>{s.tier}</div>
                    <span className={`admin-order-status admin-order-status--${s.status}`} style={{ textTransform: 'capitalize', fontSize: 11 }}>{s.status}</span>
                  </div>
                  <div style={{ fontSize: 13, color: 'var(--g600)', lineHeight: 1.8 }}>
                    <div>Price: NPR {s.price ? parseFloat(s.price).toLocaleString() : '—'}/month</div>
                    <div>Payment: {s.payment_method === 'khalti' ? 'Khalti' : 'Cash on Delivery'} · {s.payment_status === 'paid' ? 'Paid' : 'Pending'}</div>
                    <div>Next delivery: {s.next_delivery ? new Date(s.next_delivery).toLocaleDateString() : 'N/A'}</div>
                    {s.cancelled_at && <div>Cancelled: {new Date(s.cancelled_at).toLocaleDateString()}</div>}
                  </div>
                  {(s.status === 'active' || s.status === 'pending') && (
                    <button
                      className="btn btn-outline-sm"
                      style={{ marginTop: 12, fontSize: 13, padding: '8px 16px', color: 'var(--terra)', borderColor: 'var(--terra)' }}
                      onClick={() => handleCancel(s.id)}
                      disabled={cancellingId === s.id}
                    >
                      {cancellingId === s.id ? 'Cancelling...' : 'Cancel Subscription'}
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
          <button className="btn btn-outline-sm" style={{ marginTop: 20, width: '100%' }} onClick={() => navigate('/', { replace: true })}>
            Back to Home
          </button>
        </div>
      </div>
      <Footer />
      <BackToTop />
    </>
  )
}
