interface ShopByMoodProps {
  moodCounts: Record<string, number>
}

const MOOD_DEFS = [
  { key: 'calm', name: 'Calm & Serene', bg: '#e8f5e9', color: '#2e7d32', icon: '🌿' },
  { key: 'energetic', name: 'Energetic & Bright', bg: '#fff3e0', color: '#e65100', icon: '🌻' },
  { key: 'romantic', name: 'Romantic & Tender', bg: '#fce4ec', color: '#880e4f', icon: '🌹' },
  { key: 'focus', name: 'Focus & Clarity', bg: '#e3f2fd', color: '#0d47a1', icon: '🪴' },
  { key: 'wild', name: 'Wild & Exotic', bg: '#f3e5f5', color: '#4a148c', icon: '🌺' },
]

export default function ShopByMood({ moodCounts }: ShopByMoodProps) {
  const handleMoodClick = (key: string) => {
    const shopSection = document.getElementById('shop')
    if (shopSection) shopSection.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <section className="section mood-section reveal">
      <div className="section-tag">✦ Find your perfect match</div>
      <h2 className="section-title">
        Shop by <span className="italic g500">Mood</span>
      </h2>
      <p className="section-subtitle">
        Not sure what you're looking for? Choose how you want to feel.
      </p>
      <div className="mood-grid reveal-stagger">
        {MOOD_DEFS.map((mood, i) => {
          const count = moodCounts[mood.key] || 0
          return (
            <div
              key={mood.key}
              className="mood-card reveal-scale"
              style={{ '--i': i, background: mood.bg, color: mood.color } as React.CSSProperties}
              tabIndex={0}
              role="button"
              aria-label={`${mood.name}: ${count} plants`}
              onClick={() => handleMoodClick(mood.key)}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') handleMoodClick(mood.key) }}
            >
              <span className="mood-count">{count} plants</span>
              <div className="mood-icon">{mood.icon}</div>
              <div className="mood-name">{mood.name}</div>
              <div className="mood-desc">
                Perfect for {mood.name.toLowerCase()} spaces
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}
