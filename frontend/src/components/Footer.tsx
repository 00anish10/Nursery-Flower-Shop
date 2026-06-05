import { Link } from 'react-router-dom'

const SOCIALS = [
  { icon: '📷', label: 'Instagram', href: '#' },
  { icon: '🐦', label: 'Twitter', href: '#' },
  { icon: '▶️', label: 'YouTube', href: '#' },
]

const FOOTER_COLUMNS = [
  {
    heading: 'Shop',
    links: [
      { label: 'Indoor Plants', href: '#shop' },
      { label: 'Outdoor Plants', href: '#shop' },
      { label: 'Rare & Exotic', href: '#shop' },
      { label: 'Bouquets', href: '#shop' },
      { label: 'Pots & Planters', href: '#shop' },
      { label: 'Soil & Tools', href: '#shop' },
    ],
  },
  {
    heading: 'Learn',
    links: [
      { label: 'Plant Care Blog', href: '#care' },
      { label: 'Care Guides A–Z', href: '#care' },
      { label: 'Workshops', href: '#workshops' },
      { label: 'Plant Quiz', href: '#' },
      { label: 'AR Visualiser', href: '#collections' },
    ],
  },
  {
    heading: 'Company',
    links: [
      { label: 'About Us', href: '#about' },
      { label: 'Our Nursery', href: '#about' },
      { label: 'Sustainability', href: '/info/sustainability' },
      { label: 'Careers', href: '/info/careers' },
      { label: 'Contact', href: '/info/contact' },
    ],
  },
]

export default function Footer() {
  const year = new Date().getFullYear()

  return (
    <footer className="footer" role="contentinfo">
      <div className="footer-vine" aria-hidden="true" />
      <div className="footer-grid">
        <div className="footer-brand">
          <div className="footer-logo">
            Bloom<span className="footer-amp">&</span>Roots
          </div>
          <p className="footer-desc">
            Kathmandu's premier nursery & flower shop. Rare botanicals,
            handcrafted bouquets, and living arrangements curated for spaces
            that breathe.
          </p>
          <nav className="footer-socials" aria-label="Social media links">
            {SOCIALS.map((s, i) => (
              <a
                key={i}
                href={s.href}
                className="footer-social-icon"
                aria-label={s.label}
                target="_blank"
                rel="noopener noreferrer"
              >
                {s.icon}
              </a>
            ))}
          </nav>
        </div>
        {FOOTER_COLUMNS.map((col, i) => (
          <div key={i} className="footer-col">
            <h4 className="footer-heading">{col.heading}</h4>
            <ul className="footer-links">
              {col.links.map((link, j) => (
                <li key={j}>
                  {link.href.startsWith('/') ? (
                    <Link to={link.href}>{link.label}</Link>
                  ) : (
                    <a href={link.href} onClick={(e) => {
                      e.preventDefault()
                      const el = document.querySelector(link.href)
                      if (el) el.scrollIntoView({ behavior: 'smooth' })
                    }}>
                      {link.label}
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="footer-bottom">
        <span>© {year} Bloom & Roots. Crafted with 🌿 in Kathmandu.</span>
        <span>
          <Link to="/info/privacy">Privacy</Link>
          {' · '}
          <Link to="/info/terms">Terms</Link>
          {' · '}
          <Link to="/info/shipping">Shipping Policy</Link>
        </span>
      </div>
    </footer>
  )
}
