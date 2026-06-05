import { useState } from 'react'
import type { Plant } from '../hooks/types'
import { useCart } from '../hooks/CartContext'
import { useAuth } from '../hooks/AuthContext'
import { useNavigate } from 'react-router-dom'

interface LivingCollectionProps {
  plants: Plant[]
  loading: boolean
}

function PlantSvg({ name, index }: { name: string; index: number }) {
  const svgs = [
    // Monstera-like
    <svg key="0" className="plant-svg" viewBox="0 0 400 560" preserveAspectRatio="xMidYMid slice">
      <defs><radialGradient id="card1bg" cx="50%" cy="50%" r="70%"><stop offset="0%" stopColor="#1a3a2a" /><stop offset="100%" stopColor="#0d1f15" /></radialGradient></defs>
      <rect width="400" height="560" fill="url(#card1bg)" />
      <rect x="195" y="120" width="10" height="280" rx="4" fill="#4a7c5f" />
      <ellipse cx="200" cy="220" rx="100" ry="60" fill="#2d6a4f" opacity=".9" />
      <ellipse cx="200" cy="200" rx="80" ry="50" fill="#40916c" opacity=".8" />
      <ellipse cx="200" cy="190" rx="60" ry="40" fill="#74c69d" opacity=".6" />
      <path d="M200 200 Q160 120 120 160 Q100 180 140 200 Q160 210 200 200Z" fill="#2d6a4f" />
      <path d="M200 200 Q240 120 280 160 Q300 180 260 200 Q240 210 200 200Z" fill="#40916c" />
      <circle cx="160" cy="160" r="4" fill="#e9c46a" opacity=".7" />
      <circle cx="240" cy="180" r="3" fill="#74c69d" opacity=".8" />
      <circle cx="130" cy="200" r="2" fill="#e9c46a" opacity=".5" />
    </svg>,
    // Bird of Paradise-like
    <svg key="1" className="plant-svg" viewBox="0 0 200 280" preserveAspectRatio="xMidYMid slice">
      <rect width="200" height="280" fill="#1f3a2a" />
      <rect x="93" y="70" width="6" height="160" rx="3" fill="#4a7c5f" />
      <rect x="75" y="220" width="40" height="20" rx="3" fill="#5c3a1e" />
      <path d="M95 95 L50 140 L80 145 Z" fill="#2d6a4f" />
      <path d="M100 85 L150 120 L120 135 Z" fill="#40916c" />
      <path d="M105 100 L160 150 L125 155 Z" fill="#74c69d" opacity=".7" />
      <circle cx="100" cy="140" r="12" fill="#e76f51" />
      <circle cx="100" cy="140" r="6" fill="#f4a261" />
      <circle cx="85" cy="155" r="6" fill="#e76f51" />
      <circle cx="115" cy="155" r="5" fill="#f4a261" />
    </svg>,
    // Orchid-like
    <svg key="2" className="plant-svg" viewBox="0 0 200 280" preserveAspectRatio="xMidYMid slice">
      <rect width="200" height="280" fill="#2a1a2a" />
      <rect x="95" y="120" width="6" height="100" rx="3" fill="#5c3a3a" />
      <ellipse cx="100" cy="100" rx="35" ry="35" fill="#c77dff" opacity=".3" />
      <ellipse cx="100" cy="95" rx="28" ry="28" fill="#c77dff" opacity=".5" />
      <ellipse cx="100" cy="90" rx="20" ry="20" fill="#e0aaff" opacity=".6" />
      <ellipse cx="100" cy="88" rx="12" ry="12" fill="#c77dff" opacity=".8" />
      <circle cx="100" cy="88" r="5" fill="#e9c46a" />
    </svg>,
    // Peace Lily-like
    <svg key="3" className="plant-svg" viewBox="0 0 200 280" preserveAspectRatio="xMidYMid slice">
      <rect width="200" height="280" fill="#1a2a1a" />
      <rect x="95" y="100" width="6" height="130" rx="3" fill="#4a7c5f" />
      <circle cx="100" cy="90" r="30" fill="#fefae0" opacity=".1" />
      <circle cx="100" cy="85" r="24" fill="#fefae0" opacity=".2" />
      <circle cx="100" cy="82" r="18" fill="#fefae0" opacity=".3" />
      <circle cx="100" cy="80" r="12" fill="#fefae0" opacity=".5" />
      <circle cx="100" cy="78" r="7" fill="#fefae0" opacity=".8" />
      <circle cx="100" cy="78" r="3" fill="#e9c46a" />
    </svg>,
  ]
  return svgs[index % svgs.length] || svgs[0]
}

export default function LivingCollection({ plants, loading }: LivingCollectionProps) {
  const [addedIds, setAddedIds] = useState<Set<number>>(new Set())
  const totalCount = plants.length > 0 ? Math.max(plants.length * 60, 840) : 840
  const { addToCart } = useCart()
  const { isAuthenticated } = useAuth()
  const navigate = useNavigate()

  const handleAddToCart = async (plantId: number) => {
    if (!isAuthenticated) { navigate('/login', { state: { from: '/' } }); return }
    try {
      await addToCart(plantId)
      setAddedIds((prev) => new Set(prev).add(plantId))
      setTimeout(() => setAddedIds((prev) => { const next = new Set(prev); next.delete(plantId); return next }), 1500)
    } catch {}
  }

  const handleViewAll = () => {
    navigate('/shop')
  }

  if (loading) {
    return (
      <section className="section reveal visible">
        <div className="section-header-row">
          <div>
            <div className="section-tag">✦ Curated for you</div>
            <h2 className="section-title">Living <span className="italic terra">Collection</span></h2>
          </div>
        </div>
        <div className="living-grid">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className={`plant-card skeleton ${i === 1 ? 'large' : ''}`}>
              <div className="skeleton-pulse" />
            </div>
          ))}
        </div>
      </section>
    )
  }

  if (plants.length === 0) {
    return (
      <section className="section reveal visible">
        <div className="section-header-row">
          <div>
            <div className="section-tag">✦ Curated for you</div>
            <h2 className="section-title">Living <span className="italic terra">Collection</span></h2>
          </div>
          <button className="btn btn-outline-sm" onClick={handleViewAll}>View All {totalCount}+ →</button>
        </div>
        <div className="empty-state">
          <span className="empty-icon">🌱</span>
          <p>No plants available yet. Check back soon!</p>
        </div>
      </section>
    )
  }

  return (
    <section className="section reveal visible">
      <div className="section-header-row">
        <div>
          <div className="section-tag">✦ Curated for you</div>
          <h2 className="section-title">
            Living <span className="italic terra">Collection</span>
          </h2>
          <p className="section-subtitle">
            Rare and uncommon plants, hand-selected for your space.
          </p>
        </div>
        <button className="btn btn-outline-sm" onClick={handleViewAll}>View All {totalCount}+ →</button>
      </div>
      <div className="living-grid reveal-stagger">
        {plants.slice(0, 4).map((plant, i) => {
          const isLarge = i === 0
          return (
            <div
              key={plant.id}
              className={`plant-card${isLarge ? ' large' : ''} reveal`}
              style={{ '--i': i } as React.CSSProperties}
              role="article"
              aria-label={`${plant.name} - ${plant.latin_name || ''} - NPR ${plant.price?.toLocaleString() || 'N/A'}`}
            >
              <PlantSvg name={plant.name} index={i} />
              <div className="plant-overlay" />
              <div className="plant-info">
                <div className="plant-name">{plant.name}</div>
                {plant.latin_name && <div className="plant-latin">{plant.latin_name}</div>}
                {plant.tags && plant.tags.length > 0 && (
                  <div className="plant-tags">
                    {plant.tags.slice(0, 4).map((tag) => (
                      <span key={tag} className="plant-tag">{tag}</span>
                    ))}
                  </div>
                )}
                <div className="plant-price-row">
                  <span className="plant-price">
                    NPR {plant.price?.toLocaleString() || 'N/A'}
                  </span>
                  <button
                    className={`plant-add${addedIds.has(plant.id) ? ' added' : ''}`}
                    aria-label={`Add ${plant.name} to cart`}
                    onClick={() => handleAddToCart(plant.id)}
                  >
                    {addedIds.has(plant.id) ? '✓' : '+'}
                  </button>
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}
