import type { SubscriptionPlan } from '../hooks/types'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/AuthContext'
import { apiFetch } from '../hooks/useApi'
import { showKhaltiCheckout } from '../hooks/khalti'
import { useState, useEffect } from 'react'

interface SubscriptionBoxesProps {
  plans: SubscriptionPlan[]
  loading: boolean
}

interface Notification {
  text: string
  type: 'success' | 'error'
}

export default function SubscriptionBoxes({ plans, loading }: SubscriptionBoxesProps) {
  const navigate = useNavigate()
  const { isAuthenticated } = useAuth()
  const [subscribing, setSubscribing] = useState<number | null>(null)
  const [step, setStep] = useState<'plans' | 'payment' | 'khalti'>('plans')
  const [selectedPlan, setSelectedPlan] = useState<SubscriptionPlan | null>(null)
  const [paymentMethod, setPaymentMethod] = useState<'cod' | 'khalti'>('cod')
  const [notification, setNotification] = useState<Notification | null>(null)

  useEffect(() => {
    if (step === 'plans') {
      setNotification(null)
      setPaymentMethod('cod')
    }
  }, [step])

  const showNotif = (text: string, type: 'success' | 'error') => {
    setNotification({ text, type })
  }

  const handleSubscribe = async (plan: SubscriptionPlan) => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: '/subscriptions' } })
      return
    }
    setSelectedPlan(plan)
    setStep('payment')
    setPaymentMethod('cod')
    setNotification(null)
  }

  const handleConfirmSubscribe = async () => {
    if (!selectedPlan) return
    setSubscribing(selectedPlan.id)
    setNotification(null)
    try {
      const data = await apiFetch<{ id: number }>('/subscriptions/subscribe', {
        method: 'POST',
        body: JSON.stringify({ plan_id: selectedPlan.id, payment_method: paymentMethod }),
      })

      if (paymentMethod === 'khalti') {
        setStep('khalti')
        setSubscribing(null)
        showKhaltiCheckout({
          amount: selectedPlan.price,
          productIdentity: `sub_${data.id}`,
          productName: `${selectedPlan.tier} Subscription`,
          onSuccess: async (token) => {
            setSubscribing(selectedPlan.id)
            try {
              await apiFetch('/subscriptions/verify-khalti', {
                method: 'POST',
                body: JSON.stringify({ subscription_id: data.id, token }),
              })
              showNotif(`Subscribed to ${selectedPlan.tier} via Khalti! Payment successful.`, 'success')
              setStep('plans')
            } catch (err: any) {
              showNotif(err.message || 'Khalti payment failed. Please try again or choose Cash on Delivery.', 'error')
              setStep('payment')
            } finally {
              setSubscribing(null)
            }
          },
          onError: () => {
            showNotif('Khalti payment failed. Please try again or choose Cash on Delivery.', 'error')
            setStep('payment')
          },
        })
        return
      }

      showNotif(`Subscribed to ${selectedPlan.tier}! Check your orders for details.`, 'success')
      setStep('plans')
    } catch (err: any) {
      showNotif(err.message || 'Subscription failed. Please try again.', 'error')
    } finally {
      setSubscribing(null)
    }
  }
  if (loading) {
    return (
      <section className="section subs-section reveal">
        <div className="section-tag">✦ Monthly delight</div>
        <h2 className="section-title">Subscription Garden Boxes</h2>
        <p className="section-subtitle">Fresh plants delivered to your door every month.</p>
        <div className="subs-grid">
          {[1, 2, 3].map((i) => (
            <div key={i} className="sub-card skeleton">
              <div className="skeleton-pulse" style={{ height: 400 }} />
            </div>
          ))}
        </div>
      </section>
    )
  }

  if (plans.length === 0) {
    return (
      <section className="section subs-section reveal">
        <div className="section-tag">✦ Monthly delight</div>
        <h2 className="section-title">Subscription Garden Boxes</h2>
        <p className="section-subtitle">Fresh plants delivered to your door every month.</p>
        <div className="empty-state">
          <span className="empty-icon">📦</span>
          <p>Subscription plans coming soon!</p>
        </div>
      </section>
    )
  }

  return (
    <section className="section subs-section reveal">
      <div className="section-tag">✦ Monthly delight</div>
      <h2 className="section-title">Subscription Garden Boxes</h2>
      <p className="section-subtitle">
        Fresh plants, soils, and surprises delivered to your door every month.
      </p>
      <div className="subs-grid reveal-stagger">
        {plans.map((sub, i) => (
          <div key={sub.id} className={`sub-card reveal-scale ${step !== 'plans' && selectedPlan?.id === sub.id ? 'sub-card--dimmed' : ''}`} style={{ '--i': i } as React.CSSProperties} tabIndex={0} role="article" aria-label={`${sub.tier} plan - NPR ${sub.price.toLocaleString()}/month`}>
            {sub.is_popular && <div className="popular-ribbon">Most Popular</div>}
            <div
              className="sub-header"
              style={{ background: sub.header_bg, color: sub.header_color }}
            >
              <div className="sub-icon">{sub.icon}</div>
              <div className="sub-tier">{sub.tier}</div>
              <div className="sub-tagline">{sub.tagline}</div>
              <div className="sub-price">
                NPR {sub.price.toLocaleString()}<span className="sub-period">/month</span>
              </div>
            </div>
            <div className="sub-body">
              <ul className="sub-features">
                {sub.features?.map((f, i) => (
                  <li key={i}>🌿 {f}</li>
                ))}
              </ul>
              <button
                className="sub-cta"
                style={{ background: sub.cta_bg, color: sub.cta_color }}
                onClick={() => handleSubscribe(sub)}
                disabled={subscribing === sub.id || (step !== 'plans' && selectedPlan?.id !== sub.id)}
              >
                {subscribing === sub.id ? 'Subscribing...' : sub.cta_text}
              </button>
            </div>
          </div>
        ))}
      </div>

      {step === 'payment' && selectedPlan && (
        <div className="sub-payment-overlay">
          <div className="sub-payment-card">
            <h3 style={{ marginBottom: 8 }}>Subscribe to {selectedPlan.tier}</h3>
            <p style={{ fontSize: 14, color: 'var(--g600)', marginBottom: 20 }}>
              NPR {selectedPlan.price.toLocaleString()}/month
            </p>

            {notification && (
              <div className={`cart-notification cart-notification--${notification.type}`} style={{ marginBottom: 16 }}>
                {notification.text}
              </div>
            )}

            <label className={`cart-payment-option ${paymentMethod === 'cod' ? 'selected' : ''}`}>
              <input type="radio" name="sub-payment" value="cod" checked={paymentMethod === 'cod'} onChange={() => { setPaymentMethod('cod'); setNotification(null) }} />
              <span className="cart-payment-icon">💵</span>
              <div className="cart-payment-info">
                <strong>Cash on Delivery</strong>
                <span>Pay when you receive your first box</span>
              </div>
            </label>

            <label className={`cart-payment-option ${paymentMethod === 'khalti' ? 'selected' : ''}`}>
              <input type="radio" name="sub-payment" value="khalti" checked={paymentMethod === 'khalti'} onChange={() => { setPaymentMethod('khalti'); setNotification(null) }} />
              <span className="cart-payment-icon"><span style={{ fontWeight: 800, fontSize: 18 }}>K</span></span>
              <div className="cart-payment-info">
                <strong>Khalti</strong>
                <span>Pay online via Khalti</span>
              </div>
            </label>

            <div style={{ display: 'flex', gap: 8, marginTop: 20 }}>
              <button className="btn btn-outline-sm" onClick={() => setStep('plans')} style={{ flex: 1 }}>← Back</button>
              <button className="btn btn-primary" onClick={handleConfirmSubscribe} disabled={subscribing !== null} style={{ flex: 2 }}>
                {subscribing !== null ? 'Processing...' : `Subscribe (NPR ${selectedPlan.price.toLocaleString()})`}
              </button>
            </div>
          </div>
        </div>
      )}

      {step === 'khalti' && selectedPlan && (
        <div className="sub-payment-overlay">
          <div className="sub-payment-card" style={{ textAlign: 'center' }}>
            <div style={{ width: 64, height: 64, borderRadius: 16, background: '#5a2d82', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: 28, fontWeight: 800, margin: '0 auto 16px' }}>K</div>
            <h3 style={{ marginBottom: 8 }}>Khalti Payment</h3>
            <p style={{ fontSize: 24, fontWeight: 700, marginBottom: 4 }}>NPR {selectedPlan.price.toLocaleString()}</p>
            <p style={{ fontSize: 14, color: 'var(--g600)', marginBottom: 24 }}>
              {subscribing !== null ? 'Processing payment...' : 'Khalti checkout opening...'}
            </p>
            <button className="btn btn-outline-sm" onClick={() => setStep('plans')} style={{ width: '100%' }}>Cancel</button>
          </div>
        </div>
      )}
    </section>
  )
}
