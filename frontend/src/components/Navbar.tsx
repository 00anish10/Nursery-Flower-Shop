import { useState, useRef, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useCart } from '../hooks/CartContext'
import { useAuth } from '../hooks/AuthContext'
import MobileMenu from './MobileMenu'
import CartDrawer from './CartDrawer'
import AdminPanel from './AdminPanel'

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const [cartOpen, setCartOpen] = useState(false)
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const { count } = useCart()
  const { isAuthenticated, user, isAdmin, isSuperAdmin, logout } = useAuth()
  const navigate = useNavigate()
  const dropdownRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 60)
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  useEffect(() => {
    const handleCartAdd = () => setCartOpen(true)
    window.addEventListener('cart:item-added', handleCartAdd)
    return () => window.removeEventListener('cart:item-added', handleCartAdd)
  }, [])

  return (
    <>
      <nav className={`navbar${scrolled ? ' navbar-scrolled' : ''}`} role="navigation" aria-label="Main navigation">
        <div className="nav-left">
          <button
            className="hamburger"
            onClick={() => setMobileOpen(true)}
            aria-label="Open menu"
          >
            <span className="hamburger-line" />
            <span className="hamburger-line" />
            <span className="hamburger-line" />
          </button>
          <Link to="/" className="nav-logo">
            Bloom<span className="nav-logo-amp">&</span>Roots
          </Link>
        </div>
        <ul className="nav-links">
          <li><Link to="/shop">Shop</Link></li>
          <li><a href="/#collections">Collections</a></li>
          <li><a href="/#workshops">Workshops</a></li>
          <li><a href="/#care">Care Guide</a></li>
          <li><a href="/#about">About</a></li>
        </ul>
        <div className="nav-right">
          {isAuthenticated ? (
            <div className="nav-user-wrapper" ref={dropdownRef}>
              <button
                className="nav-user-btn"
                onClick={() => setDropdownOpen(!dropdownOpen)}
                aria-label="User menu"
                aria-expanded={dropdownOpen}
              >
                <span className="nav-user-avatar">
                  {user?.name?.charAt(0) || '?'}
                </span>
                <span className="nav-user-name">{user?.name?.split(' ')[0]}</span>
                {isAdmin && <span className="nav-admin-badge">{isSuperAdmin ? 'Super Admin' : 'Admin'}</span>}
              </button>
              {dropdownOpen && (
                <div className="nav-dropdown">
                  <div className="nav-dropdown-header">
                    <strong>{user?.name}</strong>
                    <span>{user?.email}</span>
                  </div>
                  <div className="nav-dropdown-items">
                    <button className="nav-dropdown-item" onClick={() => { setDropdownOpen(false); navigate('/account/profile') }}>
                      👤 My Profile
                    </button>
                    <button className="nav-dropdown-item" onClick={() => { setDropdownOpen(false); navigate('/account/orders') }}>
                      📦 My Orders
                    </button>
                    <button className="nav-dropdown-item" onClick={() => { setDropdownOpen(false); navigate('/account/subscriptions') }}>
                      🌱 My Subscriptions
                    </button>
                    {isAdmin && (
                      <button className="nav-dropdown-item admin-item" onClick={() => { setDropdownOpen(false); window.dispatchEvent(new CustomEvent('toggle-admin-panel')) }}>
                        🔧 Admin Panel
                      </button>
                    )}
                  </div>
                  <div className="nav-dropdown-footer">
                    <button
                      className="nav-dropdown-logout"
                      onClick={() => { logout(); setDropdownOpen(false); navigate('/') }}
                    >
                      Sign Out
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <Link to="/login" className="nav-signin" aria-label="Sign in">
              Sign In
            </Link>
          )}
          {!isAdmin && (
            <button
              className="nav-cart"
              onClick={() => setCartOpen(true)}
              aria-label={`Shopping cart with ${count} items`}
            >
              🛒 <span className="nav-cart-text">Cart</span>
              {count > 0 && <span className="cart-badge">{count}</span>}
            </button>
          )}
        </div>
      </nav>

      <MobileMenu isOpen={mobileOpen} onClose={() => setMobileOpen(false)} />
      {!isAdmin && <CartDrawer isOpen={cartOpen} onClose={() => setCartOpen(false)} />}
      {isAdmin && <AdminPanel />}
    </>
  )
}
