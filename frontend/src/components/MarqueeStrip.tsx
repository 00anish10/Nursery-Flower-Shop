const MARQUEE_ITEMS = [
  'Free Delivery Over NPR 2000',
  'Rare Monstera Varieties In Stock',
  'Same Day Bouquet Delivery',
  'Monthly Subscription Boxes',
  'Live Workshops Every Sunday',
  'Certified Organic Soil Blends',
]

export default function MarqueeStrip() {
  return (
    <div className="marquee reveal">
      <div className="marquee-track">
        {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((text, i) => (
          <span key={i} className="marquee-item">
            <span className="marquee-bullet" />
            {text}
          </span>
        ))}
      </div>
    </div>
  )
}
