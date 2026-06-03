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

interface AdminCategory {
  id: number
  name: string
  slug: string
}

interface AdminPlant {
  id: number
  name: string
  latin_name: string | null
  category_id: number
  category_name: string
  price: number
  stock: number
  mood: string
  seasonal_month: string | null
  is_featured: boolean
  tags: string[]
  description: string | null
  image_svg: string | null
  care_watering: string | null
  care_light: string | null
  care_humidity: string | null
  care_temp: string | null
  care_growth: string | null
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

interface PlantFormData {
  name: string
  latin_name: string
  category_id: number
  price: number
  stock: number
  mood: string
  seasonal_month: string
  is_featured: boolean
  tags: string
  description: string
  image_svg: string
  care_watering: string
  care_light: string
  care_humidity: string
  care_temp: string
  care_growth: string
}

const emptyForm: PlantFormData = {
  name: '', latin_name: '', category_id: 1, price: 0, stock: 0,
  mood: 'calm', seasonal_month: '', is_featured: false, tags: '',
  description: '', image_svg: '', care_watering: '', care_light: '',
  care_humidity: '', care_temp: '', care_growth: '',
}

const moods = ['calm', 'energetic', 'romantic', 'focus', 'wild']
const months = ['', 'january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december']

export default function AdminPanel() {
  const { user, logout } = useAuth()
  const [isOpen, setIsOpen] = useState(false)
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [contacts, setContacts] = useState<AdminContact[]>([])
  const [plants, setPlants] = useState<AdminPlant[]>([])
  const [orders, setOrders] = useState<AdminOrder[]>([])
  const [categories, setCategories] = useState<AdminCategory[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<'overview' | 'contacts' | 'plants' | 'orders'>('overview')

  // Plant form modal state
  const [formOpen, setFormOpen] = useState(false)
  const [formData, setFormData] = useState<PlantFormData>(emptyForm)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [saving, setSaving] = useState(false)

  // Delete confirmation
  const [deleteTarget, setDeleteTarget] = useState<AdminPlant | null>(null)

  // Listen for toggle event from Navbar
  useEffect(() => {
    const handler = () => setIsOpen(v => !v)
    window.addEventListener('toggle-admin-panel', handler)
    return () => window.removeEventListener('toggle-admin-panel', handler)
  }, [])

  const fetchAll = () => {
    setLoading(true)
    Promise.all([
      apiFetch<DashboardStats>('/admin/stats'),
      apiFetch<{ contacts: AdminContact[] }>('/admin/contacts'),
      apiFetch<{ plants: AdminPlant[] }>('/admin/plants'),
      apiFetch<{ orders: AdminOrder[] }>('/admin/orders'),
      apiFetch<{ categories: AdminCategory[] }>('/admin/categories'),
    ])
      .then(([statsData, contactsData, plantsData, ordersData, catsData]) => {
        setStats(statsData)
        setContacts(contactsData.contacts)
        setPlants(plantsData.plants)
        setOrders(ordersData.orders)
        setCategories(catsData.categories)
      })
      .catch((err) => console.error('Admin data fetch error:', err))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    if (!isOpen) return
    fetchAll()
  }, [isOpen])

  const updateContactStatus = async (id: number, status: string) => {
    try {
      await apiFetch(`/admin/contacts/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
        headers: { 'Content-Type': 'application/json' },
      })
      setContacts(prev => prev.map(c => c.id === id ? { ...c, status } : c))
    } catch (err) { console.error('Failed to update contact status:', err) }
  }

  const updateOrderStatus = async (id: number, status: string) => {
    try {
      await apiFetch(`/admin/orders/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
        headers: { 'Content-Type': 'application/json' },
      })
      setOrders(prev => prev.map(o => o.id === id ? { ...o, status } : o))
    } catch (err) { console.error('Failed to update order status:', err) }
  }

  // Plant CRUD
  const openAddForm = () => {
    setFormData(emptyForm)
    setEditingId(null)
    setFormOpen(true)
  }

  const openEditForm = (plant: AdminPlant) => {
    setFormData({
      name: plant.name,
      latin_name: plant.latin_name || '',
      category_id: plant.category_id,
      price: Number(plant.price),
      stock: plant.stock,
      mood: plant.mood || 'calm',
      seasonal_month: plant.seasonal_month || '',
      is_featured: plant.is_featured,
      tags: (plant.tags || []).join(', '),
      description: plant.description || '',
      image_svg: plant.image_svg || '',
      care_watering: plant.care_watering || '',
      care_light: plant.care_light || '',
      care_humidity: plant.care_humidity || '',
      care_temp: plant.care_temp || '',
      care_growth: plant.care_growth || '',
    })
    setEditingId(plant.id)
    setFormOpen(true)
  }

  const savePlant = async () => {
    setSaving(true)
    try {
      const body = {
        ...formData,
        tags: formData.tags.split(',').map(t => t.trim()).filter(Boolean),
        seasonal_month: formData.seasonal_month || null,
        is_featured: formData.is_featured,
      }
      if (editingId) {
        await apiFetch(`/admin/plants/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(body),
          headers: { 'Content-Type': 'application/json' },
        })
      } else {
        await apiFetch('/admin/plants', {
          method: 'POST',
          body: JSON.stringify(body),
          headers: { 'Content-Type': 'application/json' },
        })
      }
      setFormOpen(false)
      fetchAll()
    } catch (err) {
      console.error('Failed to save plant:', err)
      alert('Failed to save plant. Check console for details.')
    } finally {
      setSaving(false)
    }
  }

  const confirmDelete = async () => {
    if (!deleteTarget) return
    try {
      await apiFetch(`/admin/plants/${deleteTarget.id}`, { method: 'DELETE' })
      setDeleteTarget(null)
      fetchAll()
    } catch (err: any) {
      alert(err.message || 'Failed to delete plant')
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
              <div className="admin-table-toolbar">
                <span className="admin-table-count">{plants.length} products</span>
                <button className="admin-btn-primary" onClick={openAddForm}>+ Add Plant / Bouquet</button>
              </div>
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
                      <th>Featured</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {plants.map((p) => (
                      <tr key={p.id} className={p.stock < 10 ? 'admin-row-warn' : ''}>
                        <td>{p.name}</td>
                        <td>{p.category_name}</td>
                        <td>NPR {Number(p.price).toLocaleString()}</td>
                        <td>{p.stock} {p.stock < 10 && '⚠️'}</td>
                        <td>{p.is_featured ? '⭐' : '-'}</td>
                        <td>
                          <div className="admin-row-actions">
                            <button className="admin-row-btn" onClick={() => openEditForm(p)} title="Edit">✏️</button>
                            <button className="admin-row-btn admin-row-btn--danger" onClick={() => setDeleteTarget(p)} title="Delete">🗑️</button>
                          </div>
                        </td>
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
                          <select className="admin-status-select" value={o.status} onChange={(e) => updateOrderStatus(o.id, e.target.value)}>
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

        {/* Plant Form Modal */}
        {formOpen && (
          <div className="admin-modal-overlay" onClick={() => setFormOpen(false)}>
            <div className="admin-modal" onClick={e => e.stopPropagation()}>
              <div className="admin-modal-header">
                <h3>{editingId ? 'Edit Plant / Bouquet' : 'Add Plant / Bouquet'}</h3>
                <button className="admin-modal-close" onClick={() => setFormOpen(false)}>✕</button>
              </div>
              <div className="admin-modal-body">
                <div className="admin-form-row">
                  <label>Name *</label>
                  <input value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} placeholder="e.g. Classic Rose Bouquet" />
                </div>
                <div className="admin-form-row">
                  <label>Latin Name</label>
                  <input value={formData.latin_name} onChange={e => setFormData({ ...formData, latin_name: e.target.value })} placeholder="e.g. Rosa hybrida" />
                </div>
                <div className="admin-form-row">
                  <label>Category *</label>
                  <select value={formData.category_id} onChange={e => setFormData({ ...formData, category_id: Number(e.target.value) })}>
                    {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div className="admin-form-row admin-form-row--half">
                  <div>
                    <label>Price (NPR) *</label>
                    <input type="number" min={1} value={formData.price} onChange={e => setFormData({ ...formData, price: Number(e.target.value) })} />
                  </div>
                  <div>
                    <label>Stock *</label>
                    <input type="number" min={0} value={formData.stock} onChange={e => setFormData({ ...formData, stock: Number(e.target.value) })} />
                  </div>
                </div>
                <div className="admin-form-row admin-form-row--half">
                  <div>
                    <label>Mood</label>
                    <select value={formData.mood} onChange={e => setFormData({ ...formData, mood: e.target.value })}>
                      {moods.map(m => <option key={m} value={m}>{m}</option>)}
                    </select>
                  </div>
                  <div>
                    <label>Seasonal Month</label>
                    <select value={formData.seasonal_month} onChange={e => setFormData({ ...formData, seasonal_month: e.target.value })}>
                      {months.map(m => <option key={m} value={m}>{m ? m.charAt(0).toUpperCase() + m.slice(1) : 'None'}</option>)}
                    </select>
                  </div>
                </div>
                <div className="admin-form-row">
                  <label className="admin-form-checkbox">
                    <input type="checkbox" checked={formData.is_featured} onChange={e => setFormData({ ...formData, is_featured: e.target.checked })} />
                    Featured product
                  </label>
                </div>
                <div className="admin-form-row">
                  <label>Tags (comma-separated)</label>
                  <input value={formData.tags} onChange={e => setFormData({ ...formData, tags: e.target.value })} placeholder="e.g. Roses, Best Seller, Gift" />
                </div>
                <div className="admin-form-row">
                  <label>Description</label>
                  <textarea value={formData.description} onChange={e => setFormData({ ...formData, description: e.target.value })} rows={3} placeholder="Product description..." />
                </div>
                <div className="admin-form-row">
                  <label>Image SVG / Emoji</label>
                  <input value={formData.image_svg} onChange={e => setFormData({ ...formData, image_svg: e.target.value })} placeholder="🌹 or SVG markup" />
                </div>
                <div className="admin-form-row admin-form-row--half">
                  <div>
                    <label>Care: Watering</label>
                    <input value={formData.care_watering} onChange={e => setFormData({ ...formData, care_watering: e.target.value })} placeholder="Moderate" />
                  </div>
                  <div>
                    <label>Care: Light</label>
                    <input value={formData.care_light} onChange={e => setFormData({ ...formData, care_light: e.target.value })} placeholder="Bright Indirect" />
                  </div>
                </div>
                <div className="admin-form-row admin-form-row--half">
                  <div>
                    <label>Care: Humidity</label>
                    <input value={formData.care_humidity} onChange={e => setFormData({ ...formData, care_humidity: e.target.value })} placeholder="Medium (40-60%)" />
                  </div>
                  <div>
                    <label>Care: Temperature</label>
                    <input value={formData.care_temp} onChange={e => setFormData({ ...formData, care_temp: e.target.value })} placeholder="18-28°C" />
                  </div>
                </div>
                <div className="admin-form-row">
                  <label>Care: Growth Rate</label>
                  <input value={formData.care_growth} onChange={e => setFormData({ ...formData, care_growth: e.target.value })} placeholder="Moderate" />
                </div>
              </div>
              <div className="admin-modal-footer">
                <button className="admin-modal-cancel" onClick={() => setFormOpen(false)}>Cancel</button>
                <button className="admin-btn-primary" onClick={savePlant} disabled={saving || !formData.name || !formData.price}>
                  {saving ? 'Saving...' : editingId ? 'Update Product' : 'Create Product'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Delete Confirmation */}
        {deleteTarget && (
          <div className="admin-modal-overlay" onClick={() => setDeleteTarget(null)}>
            <div className="admin-modal admin-modal--small" onClick={e => e.stopPropagation()}>
              <div className="admin-modal-header">
                <h3>Delete "{deleteTarget.name}"?</h3>
                <button className="admin-modal-close" onClick={() => setDeleteTarget(null)}>✕</button>
              </div>
              <div className="admin-modal-body">
                <p>This action cannot be undone. This product will be permanently removed.</p>
                {deleteTarget.stock > 0 && (
                  <p className="admin-delete-warn">⚠️ This product has {deleteTarget.stock} items in stock.</p>
                )}
              </div>
              <div className="admin-modal-footer">
                <button className="admin-modal-cancel" onClick={() => setDeleteTarget(null)}>Cancel</button>
                <button className="admin-btn-danger" onClick={confirmDelete}>Delete Permanently</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
