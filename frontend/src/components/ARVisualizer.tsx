export default function ARVisualizer() {
  const handleTryAR = () => {
    const shopSection = document.getElementById('shop')
    if (shopSection) shopSection.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <section className="section ar-section reveal">
      <div className="ar-grid reveal-stagger">
        <div className="ar-left reveal" style={{ '--i': 0 } as React.CSSProperties}>
          <div className="ar-badge">
            <span className="pulse-dot" />
            New Feature · Beta
          </div>
          <h2 className="ar-title">
            See it in <span className="italic g300">your space</span> before buying
          </h2>
          <p className="ar-desc">
            Point your phone camera at any corner of your home and instantly see
            how a new plant will look, fit, and thrive.
          </p>
          <ul className="ar-features">
            {[
              'Real-scale AR placement in your room',
              'Compare multiple plants side by side',
              'Light sensor checks if your space suits the plant',
              'Save and share your virtual garden layout',
            ].map((f, i) => (
              <li key={i}>
                <span className="ar-check" />
                {f}
              </li>
            ))}
          </ul>
          <button className="btn btn-primary" onClick={handleTryAR}>Try AR Preview →</button>
        </div>
        <div className="ar-right reveal" style={{ '--i': 1 } as React.CSSProperties}>
          <div className="phone-mockup">
            <div className="phone-screen">
              <div className="phone-notch" />
              <div className="phone-status">
                <span>LIVE AR</span>
                <span>Room: 12 m²</span>
              </div>
              <div className="scan-area">
                <div className="scan-ring r1" />
                <div className="scan-ring r2" />
                <div className="scan-ring r3" />
                <div className="scan-center">
                  <div className="scan-center-dot" />
                </div>
                <div className="ar-corner tl" />
                <div className="ar-corner tr" />
                <div className="ar-corner bl" />
                <div className="ar-corner br" />
                <div className="scan-label">Scanning environment…</div>
              </div>
              <div className="phone-cards">
                <div className="phone-card">
                  <div className="phone-card-label">LIGHT LEVEL</div>
                  <div className="phone-card-value">Medium ✓</div>
                </div>
                <div className="phone-card">
                  <div className="phone-card-label">HUMIDITY</div>
                  <div className="phone-card-value">62% ✓</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
