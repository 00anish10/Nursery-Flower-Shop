import { useState, useEffect } from 'react'
import { useAuth } from '../hooks/AuthContext'
import { apiFetch } from '../hooks/useApi'

interface DashboardStats {
  totalPlants: number
  totalOrders: number
  totalUsers: number
  totalContacts: number
  lowStock: number
}

interface AdminPlant {
  id: number
  name: string
  price: number
  stock: number
  category_name: string
  image_url: string
}

interface AdminOrder {
  id: number
  user_name: string
  user_email: string
  total: number
  status: string
  order_date: string
}

interface AdminContact {
  id: number
  name: string
  email: string
  message: string
  status: string
  created_at: string
}

export default function AdminPanel() {
  const { user, logout } = useAuth()
  const [isOpen, setIsOpen] = useState(false)
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [contacts, setContacts] = useState<AdminContact[]>([])
  const [plants, setPlants] = useState<AdminPlant[]>([])
  const [orders, setOrders] = useState<AdminOrder[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<'overview' | 'contacts' | 'plants' | 'orders'>('overview')

  // Listen for toggle event from Navbar
  useEffect(() => {
    const handler = () => setIsOpen(v => !v)
    window.addEventListener('toggle-admin-panel', handler)
    return () => window.removeEventListener('toggle-admin-panel', handler)
  }, [])

  useEffect(() => {
    if (!isOpen) return
    setLoading(true)
    Promise.all([
      apiFetch<DashboardStats>('/admin/stats'),
      apiFetch<{ contacts: AdminContact[] }>('/admin/contacts'),
      apiFetch<{ plants: AdminPlant[] }>('/admin/plants'),
      apiFetch<{ orders: AdminOrder[] }>('/admin/orders'),
    ])
      .then(([statsData, contactsData, plantsData, ordersData]) => {
        setStats(statsData)
        setContacts(contactsData.contacts)
        setPlants(plantsData.plants)
        setOrders(ordersData.orders)
      })
      .catch((err) => {
        console.error('Admin data fetch error:', err)
      })
      .finally(() => setLoading(false))
  }, [isOpen])

  const updateContactStatus = async (id: number, status: string) => {
    try {
      await apiFetch(`/admin/contacts/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
        headers: { 'Content-Type': 'application/json' },
      })
      setContacts(prev => prev.map(c => c.id === id ? { ...c, status } : c))
    } catch (err) {
      console.error('Failed to update contact status:', err)
    }
  }

  const updateOrderStatus = async (id: number, status: string) => {
    try {
      await apiFetch(`/admin/orders/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
        headers: { 'Content-Type': 'application/json' },
      })
      setOrders(prev => prev.map(o => o.id === id ? { ...o, status } : o))
    } catch (err) {
      console.error('Failed to update order status:', err)
    }
  }

  if (!isOpen) {
    return (
      <button className="admin-fab" onClick={() => setIsOpen(true)} aria-label="Open admin panel">
        🔧
      </button>
    )
  }

  return (
    <div className="admin-overlay" onClick={() => setIsOpen(false)}>
      <div className="admin-panel" onClick={(e) => e.stopPropagation()}>
        <div className="admin-header">
          <h2 className="admin-title">Admin Dashboard</h2>
          <div className="admin-user-info">
            <span className="admin-user-badge">Admin</span>
            <span>{user?.name}</span>
            <button className="admin-logout" onClick={logout}>Logout</button>
            <button className="admin-close-btn" onClick={() => setIsOpen(false)} aria-label="Close admin panel">
              <span className="close-icon" />
            </button>
          </div>
        </div>

        <div className="admin-tabs">
          <button className={`admin-tab ${activeTab === 'overview' ? 'active' : ''}`} onClick={() => setActiveTab('overview')}>Overview</button>
          <button className={`admin-tab ${activeTab === 'contacts' ? 'active' : ''}`} onClick={() => setActiveTab('contacts')}>Messages</button>
          <button className={`admin-tab ${activeTab === 'plants' ? 'active' : ''}`} onClick={() => setActiveTab('plants')}>Plants</button>
          <button className={`admin-tab ${activeTab === 'orders' ? 'active' : ''}`} onClick={() => setActiveTab('orders')}>Orders</button>
        </div>

        <div className="admin-body">
          {activeTab === 'overview' && (
            <>
              <div className="admin-stats-grid">
                <div className="admin-stat-card">
                  <span className="admin-stat-icon">🌱</span>
                  <div className="admin-stat-value">{stats?.totalPlants ?? '-'}</div>
                  <div className="admin-stat-label">Total Plants</div>
                </div>
                <div className="admin-stat-card">
                  <span className="admin-stat-icon">📦</span>
                  <div className="admin-stat-value">{stats?.totalOrders ?? '-'}</div>
                  <div className="admin-stat-label">Orders</div>
                </div>
                <div className="admin-stat-card">
                  <span className="admin-stat-icon">👤</span>
                  <div className="admin-stat-value">{stats?.totalUsers ?? '-'}</div>
                  <div className="admin-stat-label">Users</div>
                </div>
                <div className="admin-stat-card">
                  <span className="admin-stat-icon">✉️</span>
                  <div className="admin-stat-value">{stats?.totalContacts ?? '-'}</div>
                  <div className="admin-stat-label">Messages</div>
                </div>
                <div className={`admin-stat-card ${(stats?.lowStock ?? 0) > 0 ? 'admin-stat-warn' : ''}`}>
                  <span className="admin-stat-icon">⚠️</span>
                  <div className="admin-stat-value">{stats?.lowStock ?? '-'}</div>
                  <div className="admin-stat-label">Low Stock Items</div>
                </div>
              </div>

              <div className="admin-quick-actions">
                <h3>Quick Actions</h3>
                <div className="admin-actions-grid">
                  <button className="admin-action-btn" onClick={() => setActiveTab('plants')}>🌱 Manage Plants</button>
                  <button className="admin-action-btn" onClick={() => setActiveTab('orders')}>📋 View Orders</button>
                  <button className="admin-action-btn" onClick={() => setActiveTab('contacts')}>✉️ Messages ({stats?.totalContacts})</button>
                </div>
              </div>
            </>
          )}

          {activeTab === 'contacts' && (
            <div className="admin-contacts">
              {loading ? (
                <p className="admin-empty">Loading messages...</p>
              ) : contacts.length === 0 ? (
                <p className="admin-empty">No contact messages yet.</p>
              ) : (
                <ul className="admin-contacts-list">
                  {contacts.map((c) => (
                    <li key={c.id} className={`admin-contact-item ${c.status === 'unread' ? 'admin-contact-unread' : ''}`}>
                      <div className="admin-contact-header">
                        <strong>{c.name}</strong>
                        <span className="admin-contact-email">{c.email}</span>
                        <span className={`admin-contact-status admin-contact-status--${c.status}`}>{c.status}</span>
                      </div>
                      <p className="admin-contact-message">{c.message}</p>
                      <div className="admin-contact-actions">
                        {c.status !== 'read' && (
                          <button className="admin-contact-btn" onClick={() => updateContactStatus(c.id, 'read')}>Mark Read</button>
                        )}
                        {c.status !== 'replied' && (
                          <button className="admin-contact-btn" onClick={() => updateContactStatus(c.id, 'replied')}>Mark Replied</button>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {activeTab === 'plants' && (
            <div className="admin-table-wrap">
              {loading ? (
                <p className="admin-empty">Loading plants...</p>
              ) : (
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Category</th>
                      <th>Price</th>
                      <th>Stock</th>
                    </tr>
                  </thead>
                  <tbody>
                    {plants.map((p) => (
                      <tr key={p.id} className={p.stock < 10 ? 'admin-row-warn' : ''}>
                        <td>{p.name}</td>
                        <td>{p.category_name}</td>
                        <td>NPR {p.price.toLocaleString()}</td>
                        <td>{p.stock} {p.stock < 10 && '⚠️'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}

          {activeTab === 'orders' && (
            <div className="admin-table-wrap">
              {loading ? (
                <p className="admin-empty">Loading orders...</p>
              ) : orders.length === 0 ? (
                <p className="admin-empty">No orders yet.</p>
              ) : (
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Customer</th>
                      <th>Total</th>
                      <th>Status</th>
                      <th>Date</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders.map((o) => (
                      <tr key={o.id}>
                        <td>#{o.id}</td>
                        <td>{o.user_name}<br /><small>{o.user_email}</small></td>
                        <td>NPR {Number(o.total).toLocaleString()}</td>
                        <td><span className={`admin-order-status admin-order-status--${o.status}`}>{o.status}</span></td>
                        <td>{new Date(o.order_date).toLocaleDateString()}</td>
                        <td>
                          <select
                            className="admin-status-select"
                            value={o.status}
                            onChange={(e) => updateOrderStatus(o.id, e.target.value)}
                          >
                            <option value="pending">Pending</option>
                            <option value="confirmed">Confirmed</option>
                            <option value="processing">Processing</option>
                            <option value="shipped">Shipped</option>
                            <option value="delivered">Delivered</option>
                            <option value="cancelled">Cancelled</option>
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
