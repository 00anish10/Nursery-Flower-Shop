import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/AuthContext'
import { apiFetch } from '../hooks/useApi'
import CustomCursor from './CustomCursor'

interface Order {
  id: number
  total: string
  status: string
  order_date: string
}

export default function AccountOrders() {
  const { isAuthenticated } = useAuth()
  const navigate = useNavigate()
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!isAuthenticated) { navigate('/login', { replace: true }); return }
    apiFetch<{ orders: Order[] }>('/orders')
      .then((data) => setOrders(data.orders))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [isAuthenticated, navigate])

  return (
    <div className="auth-page">
      <CustomCursor />
      <div className="auth-page-bg" />
      <div className="auth-page-card">
        <h1 className="auth-page-title">My Orders</h1>
        <div className="auth-form" style={{ marginTop: 16 }}>
          {loading && <div style={{ textAlign: 'center', padding: 20 }}>Loading orders...</div>}
          {!loading && orders.length === 0 && (
            <div style={{ textAlign: 'center', padding: 20, color: 'rgba(44,26,14,.5)' }}>No orders yet.</div>
          )}
          {!loading && orders.length > 0 && (
            <ul style={{ listStyle: 'none', padding: 0 }}>
              {orders.map((o) => (
                <li key={o.id} style={{ padding: '12px 0', borderBottom: '1px solid rgba(212,163,115,.2)' }}>
                  <strong>#{o.id}</strong> — NPR {parseFloat(o.total).toLocaleString()} — <span style={{ textTransform: 'capitalize' }}>{o.status}</span>
                  <div style={{ fontSize: 12, color: 'rgba(44,26,14,.4)' }}>{new Date(o.order_date).toLocaleDateString()}</div>
                </li>
              ))}
            </ul>
          )}
          <button className="btn btn-primary auth-submit" style={{ marginTop: 8 }} onClick={() => navigate('/', { replace: true })}>
            Back to Home
          </button>
        </div>
      </div>
    </div>
  )
}
