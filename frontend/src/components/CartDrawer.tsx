import { useCart } from '../hooks/CartContext'
import { useAuth } from '../hooks/AuthContext'
import { useNavigate } from 'react-router-dom'
import { apiFetch } from '../hooks/useApi'
import { useState } from 'react'

interface CartDrawerProps {
  isOpen: boolean
  onClose: () => void
}

export default function CartDrawer({ isOpen, onClose }: CartDrawerProps) {
  const { items, total, count, loading, updateQuantity, removeItem, refetch } = useCart()
  const { isAuthenticated } = useAuth()
  const navigate = useNavigate()
  const [checkingOut, setCheckingOut] = useState(false)

  const handleCheckout = async () => {
    if (!isAuthenticated) {
      onClose()
      navigate('/login', { state: { from: '/cart' } })
      return
    }
    setCheckingOut(true)
    try {
      await apiFetch('/orders', { method: 'POST', body: JSON.stringify({ items: items.map((i) => ({ plant_id: i.plant_id, quantity: i.quantity })) }) })
      await refetch()
      onClose()
      alert('Order placed! Check your orders for details.')
    } catch (err: any) {
      alert(err.message || 'Checkout failed. Please try again.')
    } finally {
      setCheckingOut(false)
    }
  }

  if (!isOpen) return null

  return (
    <div className="cart-overlay" onClick={onClose} role="dialog" aria-modal="true" aria-label="Shopping cart">
      <div className="cart-drawer" onClick={(e) => e.stopPropagation()}>
        <div className="cart-header">
          <h3 className="cart-title">
            Your Cart <span className="cart-count">({count})</span>
          </h3>
          <button className="cart-close" onClick={onClose} aria-label="Close cart">
            <span className="close-icon" />
          </button>
        </div>
        <div className="cart-body">
          {loading && <div className="cart-loading">Loading cart...</div>}
          {!loading && items.length === 0 && (
            <div className="cart-empty">
              <span className="cart-empty-icon">🌿</span>
              <p>Your cart is empty</p>
              <p className="cart-empty-sub">Add some plants to get started!</p>
            </div>
          )}
          {!loading && items.length > 0 && (
            <ul className="cart-items">
              {items.map((item) => (
                <li key={item.id} className="cart-item">
                  <div className="cart-item-info">
                    <span className="cart-item-name">{item.name}</span>
                    <span className="cart-item-price">
                      NPR {parseFloat(item.price || '0').toLocaleString()}
                    </span>
                  </div>
                  <div className="cart-item-actions">
                    <div className="cart-qty">
                      <button
                        onClick={() => updateQuantity(item.id, Math.max(1, item.quantity - 1))}
                        aria-label="Decrease quantity"
                      >
                        −
                      </button>
                      <span>{item.quantity}</span>
                      <button
                        onClick={() => updateQuantity(item.id, item.quantity + 1)}
                        aria-label="Increase quantity"
                      >
                        +
                      </button>
                    </div>
                    <button
                      className="cart-remove"
                      onClick={() => removeItem(item.id)}
                      aria-label={`Remove ${item.name} from cart`}
                    >
                      🗑
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
        {items.length > 0 && (
          <div className="cart-footer">
            <div className="cart-total-row">
              <span>Total</span>
              <span className="cart-total-amount">NPR {total.toLocaleString()}</span>
            </div>
            <button className="btn btn-primary cart-checkout" onClick={handleCheckout} disabled={checkingOut}>
              {checkingOut ? 'Processing...' : 'Checkout →'}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
