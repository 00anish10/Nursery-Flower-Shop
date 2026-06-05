interface BloomTimelineProps {
  currentMonth: number
}

const MONTHS = [
  { index: 1, month: 'February', icon: '🌹', flowers: 'Early Roses / Pansies / Violets', bg: '#fce4ec' },
  { index: 2, month: 'March', icon: '🌸', flowers: 'Cherry Blossom / Tulips / Daffodils', bg: '#ffebee' },
  { index: 3, month: 'April', icon: '🌼', flowers: 'Sunflowers / Marigolds / Daisy', bg: '#e8f5e9' },
  { index: 4, month: 'May', icon: '🌻', flowers: 'Peonies / Iris / Foxglove', bg: '#fff8e1' },
  { index: 5, month: 'June', icon: '🌺', flowers: 'Monsoon Ferns / Anthurium', bg: '#d8f3dc' },
  { index: 6, month: 'July', icon: '🌿', flowers: 'Hydrangea / Daylily / Lavender', bg: '#e3f2fd' },
  { index: 7, month: 'August', icon: '💐', flowers: 'Lotus / Hibiscus / Jasmine', bg: '#e8eaf6' },
  { index: 8, month: 'September', icon: '🍁', flowers: 'Aster / Goldenrod / Sedum', bg: '#fff3e0' },
  { index: 9, month: 'October', icon: '🍂', flowers: 'Chrysanthemum / Dahlia / Rose', bg: '#fce4ec' },
  { index: 10, month: 'November', icon: '🌾', flowers: 'Camellia / Winterberry / Hellebore', bg: '#ede7f6' },
  { index: 11, month: 'December', icon: '❄️', flowers: 'Poinsettia / Holly / Amaryllis', bg: '#f3e5f5' },
  { index: 0, month: 'January', icon: '⛄', flowers: 'Winter Jasmine / Snowdrop / Cyclamen', bg: '#e0f7fa' },
]

export default function BloomTimeline({ currentMonth }: BloomTimelineProps) {
  return (
    <section className="section timeline-section reveal">
      <div className="section-tag">✦ Year-round beauty</div>
      <h2 className="section-title">What's Blooming Now</h2>
      <p className="section-subtitle">
        Every season brings new wonders from our nursery.
        <span className="timeline-current">
          Currently showing: <strong>{MONTHS.find((m) => m.index === currentMonth)?.month || 'Seasonal highlights'}</strong>
        </span>
      </p>
      <div className="timeline-container reveal-stagger" role="list" aria-label="Seasonal bloom timeline">
        {MONTHS.map((m, i) => {
          const isActive = m.index === currentMonth
          return (
            <div
              key={m.month}
              className={`timeline-item${isActive ? ' active' : ''} reveal`}
              style={{ '--i': i } as React.CSSProperties}
              role="listitem"
              aria-current={isActive ? 'true' : undefined}
              tabIndex={0}
              aria-label={`${m.month}: ${m.flowers}`}
            >
              <div
                className="timeline-dot"
                style={{ background: m.bg }}
              >
                {m.icon}
              </div>
              <div className={`timeline-month${isActive ? ' active' : ''}`}>
                {m.month}
                {isActive && <span className="timeline-now">Now</span>}
              </div>
              <div className="timeline-flowers">{m.flowers}</div>
            </div>
          )
        })}
      </div>
    </section>
  )
}
