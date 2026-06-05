import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useCart } from '../hooks/CartContext'
import { useAuth } from '../hooks/AuthContext'
import type { Plant } from '../hooks/types'

interface FreshBouquetsProps {
  bouquets: Plant[]
  loading: boolean
}

export default function FreshBouquets({ bouquets, loading }: FreshBouquetsProps) {
  const navigate = useNavigate()
  const { addToCart } = useCart()
  const { isAuthenticated } = useAuth()
  const [addedIds, setAddedIds] = useState<Set<number>>(new Set())

  const handleAdd = async (plantId: number) => {
    if (!isAuthenticated) { navigate('/login', { state: { from: '/' } }); return }
    try {
      await addToCart(plantId)
      setAddedIds((prev) => new Set(prev).add(plantId))
      setTimeout(() => setAddedIds((prev) => { const next = new Set(prev); next.delete(plantId); return next }), 1500)
    } catch {}
  }

  if (loading) {
    return (
      <section className="section bouquets-section reveal">
        <div className="section-tag">✦ Fresh from our garden</div>
        <h2 className="section-title">Handcrafted <span className="italic terra">Bouquets</span></h2>
        <div className="bouquets-grid">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="bouquet-card skeleton"><div className="skeleton-pulse" style={{ height: 320 }} /></div>
          ))}
        </div>
      </section>
    )
  }

  if (bouquets.length === 0) return null

  const displayBouquets = bouquets.slice(0, 4)
  const total = bouquets.length

  return (
    <section className="section bouquets-section reveal" id="bouquets">
      <div className="section-header-row">
        <div>
          <div className="section-tag">✦ Fresh from our garden</div>
          <h2 className="section-title">Handcrafted <span className="italic terra">Bouquets</span></h2>
          <p className="section-subtitle">Same-day delivery across Kathmandu. Every arrangement tells a story.</p>
        </div>
        <button className="btn btn-outline-sm" onClick={() => navigate('/shop?category=bouquets')}>
          View All {total} →
        </button>
      </div>
      <div className="bouquets-grid reveal-stagger">
        {displayBouquets.map((b, i) => (
          <div key={b.id} className="bouquet-card reveal" style={{ '--i': i } as React.CSSProperties} tabIndex={0} role="article" aria-label={b.name}>
            <div className="bouquet-card-bg">
              <div className="bouquet-emoji">💐</div>
              <div className="bouquet-badge">{b.tags?.find((t) => ['Same-Day Delivery', 'Best Seller', 'Premium'].includes(t)) || 'Fresh'}</div>
            </div>
            <div className="bouquet-card-body">
              <h3 className="bouquet-name">{b.name}</h3>
              <p className="bouquet-desc">{b.description?.slice(0, 80)}</p>
              <div className="bouquet-tags">
                {b.tags?.filter((t) => !['Same-Day Delivery', 'Best Seller', 'Premium'].includes(t)).slice(0, 3).map((t) => (
                  <span key={t} className="bouquet-tag">{t}</span>
                ))}
              </div>
              <div className="bouquet-footer">
                <span className="bouquet-price">NPR {b.price?.toLocaleString()}</span>
                <button className={`bouquet-add${addedIds.has(b.id) ? ' added' : ''}`} onClick={() => handleAdd(b.id)} aria-label={`Add ${b.name} to cart`}>{addedIds.has(b.id) ? '✓' : '+'}</button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}
