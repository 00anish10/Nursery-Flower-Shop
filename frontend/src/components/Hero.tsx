export default function Hero() {
  return (
    <section className="hero" role="banner" aria-label="Hero banner">
      <div className="hero-bg" aria-hidden="true">
        <div className="hero-bg-blob hero-bg-blob--1" />
        <div className="hero-bg-blob hero-bg-blob--2" />
      </div>
      <div className="hero-inner hero-animate">
        <div className="hero-text">
          <span className="hero-tag">Est. 2019 · Kathmandu</span>
          <h1 className="hero-title">
            Where Nature <em>Finds</em> Home
          </h1>
          <p className="hero-desc">
            Rare botanicals, handcrafted bouquets & living arrangements —
            curated with love for spaces that breathe.
          </p>
          <div className="hero-actions">
            <a href="#shop" className="btn btn-primary">Explore Collection</a>
            <a href="#bouquets" className="btn btn-outline">Build a Bouquet ✦</a>
          </div>
          <div className="hero-metrics">
            <div className="hero-metric">
              <span className="hero-metric-num">840+</span>
              <span className="hero-metric-label">Plant Varieties</span>
            </div>
            <div className="hero-metric">
              <span className="hero-metric-num">12k</span>
              <span className="hero-metric-label">Happy Gardens</span>
            </div>
            <div className="hero-metric">
              <span className="hero-metric-num">98%</span>
              <span className="hero-metric-label">Satisfaction</span>
            </div>
          </div>
        </div>
        <div className="hero-visual" aria-hidden="true">
          <div className="hero-img-wrap">
            <img
              src="/dist/rose.jpg"
              alt=""
              className="hero-img"
              loading="eager"
            />
          </div>
          <div className="hero-accent" />
        </div>
      </div>
    </section>
  )
}
