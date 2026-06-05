import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/AuthContext'
import { apiFetch } from '../hooks/useApi'
import { showKhaltiCheckout } from '../hooks/khalti'
import CustomCursor from './CustomCursor'
import Navbar from './Navbar'
import AccountNav from './AccountNav'
import Footer from './Footer'
import BackToTop from './BackToTop'

interface OrderItem {
  id: number
  plant_id: number
  quantity: number
  price: string
  name: string
  image_svg: string | null
}

interface Order {
  id: number
  total: string
  status: string
  payment_method: string
  payment_status: string
  order_date: string
  items?: OrderItem[]
  khalti_transaction_id?: string
}

interface Notification {
  text: string
  type: 'success' | 'error'
}

export default function AccountOrders() {
  const { isAuthenticated } = useAuth()
  const navigate = useNavigate()
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [expandedId, setExpandedId] = useState<number | null>(null)
  const [details, setDetails] = useState<Record<number, OrderItem[]>>({})
  const [loadingDetail, setLoadingDetail] = useState<number | null>(null)
  const [processingId, setProcessingId] = useState<number | null>(null)
  const [notification, setNotification] = useState<Notification | null>(null)

  const showNotif = (text: string, type: 'success' | 'error') => {
    setNotification({ text, type })
    if (type === 'success') setTimeout(() => setNotification(null), 4000)
  }

  const fetchOrders = () => {
    apiFetch<{ orders: Order[] }>('/orders')
      .then((data) => setOrders(data.orders))
      .catch(() => {})
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    if (!isAuthenticated) { navigate('/login', { replace: true }); return }
    fetchOrders()
  }, [isAuthenticated, navigate])

  const toggleExpand = async (orderId: number) => {
    if (expandedId === orderId) {
      setExpandedId(null)
      return
    }
    setExpandedId(orderId)
    if (!details[orderId]) {
      setLoadingDetail(orderId)
      try {
        const data = await apiFetch<{ items: OrderItem[] }>(`/orders/${orderId}`)
        setDetails(prev => ({ ...prev, [orderId]: data.items }))
      } catch {
        setDetails(prev => ({ ...prev, [orderId]: [] }))
      } finally {
        setLoadingDetail(null)
      }
    }
  }

  const handleRetryPayment = async (order: Order) => {
    setProcessingId(order.id)
    setNotification(null)
    try {
      await apiFetch('/orders/retry-payment', {
        method: 'POST',
        body: JSON.stringify({ order_id: order.id }),
      })

      showKhaltiCheckout({
        amount: parseFloat(order.total),
        productIdentity: String(order.id),
        productName: `Order #${order.id}`,
        onSuccess: async (token) => {
          try {
            await apiFetch('/orders/verify-khalti', {
              method: 'POST',
              body: JSON.stringify({ order_id: order.id, token }),
            })
            showNotif('Payment successful! Order confirmed.', 'success')
            fetchOrders()
          } catch (err: any) {
            showNotif(err.message || 'Payment verification failed.', 'error')
          }
        },
        onError: (err) => {
          const msg = err?.message === 'KhaltiCheckout not loaded'
            ? 'Khalti checkout could not load (khalti.com unreachable). Try again or cancel this order.'
            : (err?.message || 'Khalti payment failed. Please try again.')
          showNotif(msg, 'error')
        },
      })
    } catch (err: any) {
      showNotif(err.message || 'Failed to retry payment.', 'error')
    } finally {
      setProcessingId(null)
    }
  }

  const handleCancelOrder = async (orderId: number) => {
    if (!confirm('Cancel this order? Items will be returned to stock.')) return
    setProcessingId(orderId)
    setNotification(null)
    try {
      await apiFetch('/orders/cancel-pending', {
        method: 'POST',
        body: JSON.stringify({ order_id: orderId }),
      })
      showNotif('Order cancelled.', 'success')
      fetchOrders()
    } catch (err: any) {
      showNotif(err.message || 'Failed to cancel order.', 'error')
    } finally {
      setProcessingId(null)
    }
  }

  if (!isAuthenticated) return null

  const isPendingKhalti = (o: Order) =>
    o.payment_method === 'khalti' && o.payment_status !== 'paid' && o.status !== 'cancelled'

  return (
    <>
      <CustomCursor />
      <Navbar />
      <div className="auth-page page-enter" style={{ paddingTop: 100 }}>
        <div className="auth-page-bg" />
        <div className="auth-page-card">
          <AccountNav />
          <h1 className="auth-page-title">My Orders</h1>
          <div className="auth-form" style={{ marginTop: 16 }}>
            {notification && (
              <div className={`cart-notification cart-notification--${notification.type}`} style={{ marginBottom: 12 }}>
                {notification.text}
              </div>
            )}
            {loading && <div style={{ textAlign: 'center', padding: 20 }}>Loading orders...</div>}
            {!loading && orders.length === 0 && (
              <div style={{ textAlign: 'center', padding: 20, color: 'rgba(44,26,14,.5)' }}>No orders yet.</div>
            )}
            {!loading && orders.length > 0 && (
              <ul style={{ listStyle: 'none', padding: 0 }}>
                {orders.map((o, i) => (
                  <li key={o.id} className="reveal visible" style={{ '--i': i } as any}>
                    <div
                      onClick={() => toggleExpand(o.id)}
                      style={{
                        padding: '12px 0',
                        borderBottom: '1px solid rgba(212,163,115,.2)',
                        cursor: 'pointer',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                      }}
                    >
                      <div>
                        <strong>#{o.id}</strong> — NPR {parseFloat(o.total).toLocaleString()}
                        <span className={`admin-order-status admin-order-status--${o.status}`} style={{ marginLeft: 8, fontSize: 11 }}>{o.status}</span>
                        <div style={{ fontSize: 12, color: 'rgba(44,26,14,.4)', marginTop: 4 }}>
                          {new Date(o.order_date).toLocaleDateString()}
                          {' · '}
                          {o.payment_method === 'khalti' ? 'Khalti' : 'Cash on Delivery'}
                          {' · '}
                          {o.payment_status === 'paid' ? 'Paid' : 'Unpaid'}
                        </div>
                      </div>
                      <span style={{ fontSize: 18, color: 'rgba(44,26,14,.3)', transition: 'transform .2s', transform: expandedId === o.id ? 'rotate(180deg)' : 'none' }}>
                        ▾
                      </span>
                    </div>
                    {expandedId === o.id && (
                      <div style={{ padding: '12px 0 12px 16px', background: 'var(--fog)', borderRadius: 12, marginBottom: 8 }}>
                        {loadingDetail === o.id ? (
                          <p style={{ fontSize: 13, color: 'var(--g500)' }}>Loading details...</p>
                        ) : (details[o.id]?.length ?? 0) === 0 ? (
                          <p style={{ fontSize: 13, color: 'var(--g500)' }}>No items found.</p>
                        ) : (
                          details[o.id]?.map(item => (
                            <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '6px 0', fontSize: 13 }}>
                              <span>{item.name} × {item.quantity}</span>
                              <span style={{ color: 'rgba(44,26,14,.5)' }}>NPR {parseFloat(item.price).toLocaleString()}</span>
                            </div>
                          ))
                        )}
                        {isPendingKhalti(o) && (
                          <div style={{ display: 'flex', gap: 8, marginTop: 12, borderTop: '1px solid rgba(212,163,115,.2)', paddingTop: 12 }}>
                            <button
                              className="btn btn-primary"
                              style={{ flex: 1, fontSize: 13, padding: '10px 12px' }}
                              onClick={() => handleRetryPayment(o)}
                              disabled={processingId === o.id}
                            >
                              {processingId === o.id ? 'Processing...' : 'Retry Khalti Payment'}
                            </button>
                            <button
                              className="btn btn-outline-sm"
                              style={{ flex: 1, fontSize: 13, padding: '10px 12px', color: 'var(--terra)', borderColor: 'var(--terra)' }}
                              onClick={() => handleCancelOrder(o.id)}
                              disabled={processingId === o.id}
                            >
                              Cancel Order
                            </button>
                          </div>
                        )}
                      </div>
                    )}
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
      <Footer />
      <BackToTop />
    </>
  )
}
