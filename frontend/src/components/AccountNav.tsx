import { useNavigate, useLocation } from 'react-router-dom'

const tabs = [
  { label: 'Profile', path: '/account/profile', icon: '👤' },
  { label: 'Orders', path: '/account/orders', icon: '📦' },
  { label: 'Subscriptions', path: '/account/subscriptions', icon: '🌱' },
]

export default function AccountNav() {
  const navigate = useNavigate()
  const location = useLocation()

  return (
    <div className="account-nav">
      {tabs.map((tab) => (
        <button
          key={tab.path}
          className={`account-nav-tab${location.pathname === tab.path ? ' active' : ''}`}
          onClick={() => navigate(tab.path, { replace: true })}
        >
          <span className="account-nav-icon">{tab.icon}</span>
          <span className="account-nav-label">{tab.label}</span>
        </button>
      ))}
    </div>
  )
}