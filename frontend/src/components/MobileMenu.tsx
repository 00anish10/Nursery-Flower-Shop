import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'

interface MobileMenuProps {
  isOpen: boolean
  onClose: () => void
}

const NAV_ITEMS = [
  { label: 'Shop', href: '#shop' },
  { label: 'Collections', href: '#collections' },
  { label: 'Workshops', href: '#workshops' },
  { label: 'Care Guide', href: '#care' },
  { label: 'About', href: '#about' },
]

export default function MobileMenu({ isOpen, onClose }: MobileMenuProps) {
  const [visible, setVisible] = useState(false)
  const navigate = useNavigate()

  useEffect(() => {
    if (isOpen) {
      setVisible(true)
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = ''
      setTimeout(() => setVisible(false), 400)
    }
    return () => { document.body.style.overflow = '' }
  }, [isOpen])

  if (!visible) return null

  return (
    <div
      className={`mobile-menu-overlay ${isOpen ? 'open' : ''}`}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Navigation menu"
    >
      <nav
        className={`mobile-menu ${isOpen ? 'open' : ''}`}
        onClick={(e) => e.stopPropagation()}
      >
        <button className="mobile-menu-close" onClick={onClose} aria-label="Close menu">
          <span className="close-icon" />
        </button>
        <ul className="mobile-nav-links">
          {NAV_ITEMS.map((item) => (
            <li key={item.label}>
              <a
                href={item.href}
                onClick={(e) => {
                  e.preventDefault()
                  onClose()
                  const el = document.querySelector(item.href)
                  if (el) el.scrollIntoView({ behavior: 'smooth' })
                }}
              >
                {item.label}
              </a>
            </li>
          ))}
        </ul>
        <div className="mobile-menu-auth">
          <button className="btn btn-primary mobile-login-btn" onClick={() => { onClose(); navigate('/login') }}>
            Sign In
          </button>
        </div>
      </nav>
    </div>
  )
}
