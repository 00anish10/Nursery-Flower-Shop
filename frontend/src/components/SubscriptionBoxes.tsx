import type { SubscriptionPlan } from '../hooks/types'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/AuthContext'
import { apiFetch } from '../hooks/useApi'
import { useState } from 'react'

interface SubscriptionBoxesProps {
  plans: SubscriptionPlan[]
  loading: boolean
}

export default function SubscriptionBoxes({ plans, loading }: SubscriptionBoxesProps) {
  const navigate = useNavigate()
  const { isAuthenticated } = useAuth()
  const [subscribing, setSubscribing] = useState<number | null>(null)

  const handleSubscribe = async (plan: SubscriptionPlan) => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: '/subscriptions' } })
      return
    }
    setSubscribing(plan.id)
    try {
      await apiFetch('/subscriptions/subscribe', {
        method: 'POST',
        body: JSON.stringify({ plan_id: plan.id }),
      })
      alert(`Subscribed to ${plan.tier}! Check your orders for details.`)
    } catch (err: any) {
      alert(err.message || 'Subscription failed')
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
      <div className="subs-grid">
        {plans.map((sub) => (
          <div key={sub.id} className="sub-card" tabIndex={0} role="article" aria-label={`${sub.tier} plan - NPR ${sub.price.toLocaleString()}/month`}>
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
                disabled={subscribing === sub.id}
              >
                {subscribing === sub.id ? 'Subscribing...' : sub.cta_text}
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}
