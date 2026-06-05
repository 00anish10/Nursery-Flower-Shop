const CARE_BARS = [
  { icon: '💧', name: 'Watering Need', value: 'Moderate', width: 55 },
  { icon: '☀️', name: 'Light Requirement', value: 'Bright Indirect', width: 72 },
  { icon: '💨', name: 'Humidity Level', value: 'High (60–80%)', width: 78 },
  { icon: '🌡️', name: 'Temperature Range', value: '18–28°C Ideal', width: 65 },
  { icon: '🌱', name: 'Growth Speed', value: 'Fast', width: 85 },
]

export default function CareDNA() {
  return (
    <section id="care" className="section care-section reveal">
      <div className="care-grid reveal-stagger">
        <div className="care-left reveal" style={{ '--i': 0 } as React.CSSProperties}>
          <div className="section-tag">✦ Understand your plant</div>
          <h2 className="section-title">
            Every plant's <span className="italic g500">Care DNA Profile</span>
          </h2>
          <p className="section-subtitle">
            Each plant comes with a personalized care DNA — a living guide that
            adapts to your home environment.
          </p>
          <div className="care-bars">
            {CARE_BARS.map((bar) => (
              <div key={bar.name} className="care-bar">
                <div className="care-bar-header">
                  <span className="care-bar-name">{bar.icon} {bar.name}</span>
                  <span className="care-bar-value">{bar.value}</span>
                </div>
                <div className="care-bar-track">
                  <div
                    className="care-bar-fill"
                    data-width={bar.width}
                    style={{ width: 0 }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="care-right reveal" style={{ '--i': 1 } as React.CSSProperties}>
          <div className="dna-container">
            <div className="care-ring ring-1" />
            <div className="care-ring ring-2" />
            <div className="care-ring ring-3" />
            <div className="care-ring ring-4" />
            <div className="dna-center">
              <span style={{ fontSize: 36 }}>🌿</span>
              <span className="dna-label">Care DNA</span>
            </div>
            <div className="dna-satellite sat-water">
              <span>💧</span>
              <span className="sat-label">Water</span>
            </div>
            <div className="dna-satellite sat-light">
              <span>☀️</span>
              <span className="sat-label">Light</span>
            </div>
            <div className="dna-satellite sat-air">
              <span>💨</span>
              <span className="sat-label">Air</span>
            </div>
            <div className="dna-satellite sat-temp">
              <span>🌡️</span>
              <span className="sat-label">Temp</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
