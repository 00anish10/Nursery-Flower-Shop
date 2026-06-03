import { useEffect, useRef } from 'react'

const PETAL_EMOJIS = ['🌸', '🌺', '🌼', '🍃', '🌿', '🍀', '✿', '❀']

export default function Hero() {
  const petalsRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const container = petalsRef.current
    if (!container) return
    const petals: HTMLDivElement[] = []
    for (let i = 0; i < 18; i++) {
      const petal = document.createElement('div')
      petal.className = 'petal'
      petal.textContent = PETAL_EMOJIS[Math.floor(Math.random() * PETAL_EMOJIS.length)]
      petal.style.left = Math.random() * 100 + '%'
      const size = 12 + Math.random() * 16
      petal.style.fontSize = size + 'px'
      petal.style.animationDuration = 8 + Math.random() * 8 + 's'
      petal.style.animationDelay = Math.random() * 8 + 's'
      petal.setAttribute('aria-hidden', 'true')
      container.appendChild(petal)
      petals.push(petal)
    }
    return () => {
      petals.forEach((p) => p.remove())
    }
  }, [])

  const year = new Date().getFullYear()

  return (
    <section className="hero" role="banner" aria-label="Hero banner">
      <div className="hero-bg" aria-hidden="true">
        <div className="hero-morph blob-1" />
        <div className="hero-morph blob-2" />
        <div className="hero-morph blob-3" />
      </div>
      <div ref={petalsRef} className="hero-petals" aria-hidden="true" />
      <div className="hero-content">
        <div className="hero-eyebrow">
          <span className="hero-line" aria-hidden="true" />
          Est. 2019 · Kathmandu
        </div>
        <h1 className="hero-title">
          <span className="hero-line1">Where</span>{' '}
          <span className="hero-line2">Nature</span>{' '}
          <span className="hero-line3">Finds Home</span>
        </h1>
        <p className="hero-subtitle">
          Rare botanicals, handcrafted bouquets & living arrangements —
          curated with love for spaces that breathe.
        </p>
        <div className="hero-cta">
          <a href="#shop" className="btn btn-primary">Explore Collection</a>
          <a href="#bouquets" className="btn btn-outline">Build a Bouquet ✦</a>
        </div>
        <div className="hero-stats">
          <div className="hero-stat">
            <span className="hero-stat-num">840+</span>
            <span className="hero-stat-label">Plant Varieties</span>
          </div>
          <div className="hero-stat">
            <span className="hero-stat-num">12k</span>
            <span className="hero-stat-label">Happy Gardens</span>
          </div>
          <div className="hero-stat">
            <span className="hero-stat-num">98%</span>
            <span className="hero-stat-label">Satisfaction</span>
          </div>
        </div>
      </div>
    </section>
  )
}
