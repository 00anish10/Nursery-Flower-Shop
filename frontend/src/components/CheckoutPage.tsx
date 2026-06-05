import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/AuthContext'
import { useCart } from '../hooks/CartContext'
import { apiFetch } from '../hooks/useApi'
import { showKhaltiCheckout } from '../hooks/khalti'
import CustomCursor from './CustomCursor'
import Navbar from './Navbar'
import Footer from './Footer'
import BackToTop from './BackToTop'

interface Notification {
  text: string
  type: 'success' | 'error'
}

export default function CheckoutPage() {
  const { isAuthenticated } = useAuth()
  const navigate = useNavigate()
  const { items, total, loading, refetch } = useCart()
  const [paymentMethod, setPaymentMethod] = useState<'cod' | 'khalti'>('cod')
  const [submitting, setSubmitting] = useState(false)
  const [notification, setNotification] = useState<Notification | null>(null)

  useEffect(() => {
    if (!isAuthenticated) { navigate('/login', { state: { from: '/checkout' } }); return }
  }, [isAuthenticated, navigate])

  useEffect(() => {
    if (!loading && items.length === 0) {
      navigate('/shop', { replace: true })
    }
  }, [loading, items, navigate])

  const showNotif = (text: string, type: 'success' | 'error') => {
    setNotification({ text, type })
  }

  const handlePlaceOrder = async () => {
    setSubmitting(true)
    setNotification(null)
    try {
      const data = await apiFetch<{ id: number }>('/orders', {
        method: 'POST',
        body: JSON.stringify({
          items: items.map((i) => ({ plant_id: i.plant_id, quantity: i.quantity })),
          payment_method: paymentMethod,
        }),
      })

      if (paymentMethod === 'khalti') {
        setSubmitting(false)
        showKhaltiCheckout({
          amount: total,
          productIdentity: String(data.id),
          productName: `Order #${data.id}`,
          onSuccess: async (token) => {
            setSubmitting(true)
            try {
              await apiFetch('/orders/verify-khalti', {
                method: 'POST',
                body: JSON.stringify({ order_id: data.id, token }),
              })
              await refetch()
              showNotif('Payment successful! Order placed.', 'success')
              setTimeout(() => navigate('/account/orders', { replace: true }), 2000)
            } catch (err: any) {
              showNotif(err.message || 'Khalti payment failed. Please try again or choose Cash on Delivery.', 'error')
            } finally {
              setSubmitting(false)
            }
          },
          onError: (err) => {
            const msg = err?.message === 'KhaltiCheckout not loaded'
              ? 'Khalti checkout could not load (khalti.com unreachable). Please use Cash on Delivery.'
              : (err?.message || 'Khalti payment failed. Please try again or choose Cash on Delivery.')
            showNotif(msg, 'error')
            setSubmitting(false)
          },
        })
        return
      }

      await refetch()
      showNotif('Order placed! Check your orders for details.', 'success')
      setTimeout(() => navigate('/account/orders', { replace: true }), 2000)
    } catch (err: any) {
      showNotif(err.message || 'Checkout failed. Please try again.', 'error')
      setSubmitting(false)
    }
  }

  if (!isAuthenticated || (items.length === 0 && !loading)) return null

  return (
    <>
      <CustomCursor />
      <Navbar />
      <div className="auth-page page-enter" style={{ paddingTop: 100 }}>
        <div className="auth-page-bg" />
        <div className="auth-page-card" style={{ maxWidth: 520 }}>
          <div className="reveal visible">
            <h1 className="auth-page-title">Checkout</h1>
          </div>

          {loading ? (
            <p style={{ textAlign: 'center', padding: 40, color: 'var(--g500)' }}>Loading cart...</p>
          ) : (
            <div className="auth-form reveal visible" style={{ marginTop: 16 }}>
              {notification && (
                <div className={`cart-notification cart-notification--${notification.type}`} style={{ marginBottom: 16 }}>
                  {notification.text}
                </div>
              )}

              <div className="auth-field">
                <label>Order Summary</label>
                <div style={{ background: 'var(--fog)', borderRadius: 12, padding: 12 }}>
                  {items.map((item) => (
                    <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '6px 0', fontSize: 14, borderBottom: '1px solid rgba(212,163,115,.15)' }}>
                      <span>{item.name} × {item.quantity}</span>
                      <span style={{ color: 'rgba(44,26,14,.5)' }}>NPR {parseFloat(item.price || '0').toLocaleString()}</span>
                    </div>
                  ))}
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, fontSize: 16, paddingTop: 12, marginTop: 4 }}>
                    <span>Total</span>
                    <span>NPR {total.toLocaleString()}</span>
                  </div>
                </div>
              </div>

              <div className="auth-field">
                <label>Payment Method</label>
                <label className={`cart-payment-option ${paymentMethod === 'cod' ? 'selected' : ''}`} style={{ marginBottom: 8 }}>
                  <input type="radio" name="checkout-payment" value="cod" checked={paymentMethod === 'cod'} onChange={() => { setPaymentMethod('cod'); setNotification(null) }} />
                  <span className="cart-payment-icon">💵</span>
                  <div className="cart-payment-info">
                    <strong>Cash on Delivery</strong>
                    <span>Pay when you receive your order</span>
                  </div>
                </label>
                <label className={`cart-payment-option ${paymentMethod === 'khalti' ? 'selected' : ''}`}>
                  <input type="radio" name="checkout-payment" value="khalti" checked={paymentMethod === 'khalti'} onChange={() => { setPaymentMethod('khalti'); setNotification(null) }} />
                  <span className="cart-payment-icon"><span style={{ fontWeight: 800, fontSize: 18 }}>K</span></span>
                  <div className="cart-payment-info">
                    <strong>Khalti</strong>
                    <span>Pay online via Khalti</span>
                  </div>
                </label>
              </div>

              <button className="btn btn-primary auth-submit" onClick={handlePlaceOrder} disabled={submitting} style={{ marginTop: 8 }}>
                {submitting ? 'Processing...' : `Place Order (NPR ${total.toLocaleString()})`}
              </button>
              <button className="btn btn-outline-sm" style={{ marginTop: 8, width: '100%' }} onClick={() => navigate('/shop', { replace: true })}>
                ← Continue Shopping
              </button>
            </div>
          )}
        </div>
      </div>
      <Footer />
      <BackToTop />
    </>
  )
}
