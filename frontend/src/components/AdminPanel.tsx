import { useState, useEffect } from 'react'
import { useAuth } from '../hooks/AuthContext'
import { apiFetch } from '../hooks/useApi'

interface DashboardStats {
  totalPlants: number
  totalOrders: number
  totalCustomers: number
  totalContacts: number
  lowStock: number
}

interface AdminPlant {
  id: number; name: string; latin_name: string | null; category_id: number
  category_name: string; price: number; stock: number; mood: string
  seasonal_month: string | null; is_featured: boolean; tags: string[]
  description: string | null; image_svg: string | null
  care_watering: string | null; care_light: string | null
  care_humidity: string | null; care_temp: string | null; care_growth: string | null
}

interface AdminOrder {
  id: number; user_name: string; user_email: string; total: number; status: string; order_date: string
}

interface AdminContact {
  id: number; name: string; email: string; message: string; status: string; created_at: string
}

interface AdminCustomer {
  id: number; name: string; email: string; phone: string | null; role: string
  is_banned: boolean; banned_at: string | null; created_at: string
  order_count: number; total_spent: string
}

interface AdminCategory {
  id: number; name: string; slug: string
}

interface AuditLog {
  id: number; user_id: number | null; user_name: string | null; user_email: string
  action: string; entity_type: string | null; entity_id: number | null
  details: any; ip_address: string | null; created_at: string
}

interface AdminUser {
  id: number; name: string; email: string; role: string; created_at: string
}

interface RevenueData {
  summary: { total_revenue: string; total_orders: number; avg_order_value: string; unique_customers: number }
  monthly: Array<{ month: string; revenue: string; orders: number }>
}

type Tab = 'overview' | 'products' | 'orders' | 'customers' | 'contacts' | 'admins' | 'audit' | 'revenue' | 'reports'

const moods = ['calm', 'energetic', 'romantic', 'focus', 'wild']
const months = ['', 'january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december']

export default function AdminPanel() {
  const { user, logout, isSuperAdmin, isAdmin } = useAuth()
  const [isOpen, setIsOpen] = useState(false)
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [contacts, setContacts] = useState<AdminContact[]>([])
  const [plants, setPlants] = useState<AdminPlant[]>([])
  const [orders, setOrders] = useState<AdminOrder[]>([])
  const [customers, setCustomers] = useState<AdminCustomer[]>([])
  const [categories, setCategories] = useState<AdminCategory[]>([])
  const [admins, setAdmins] = useState<AdminUser[]>([])
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([])
  const [revenue, setRevenue] = useState<RevenueData | null>(null)
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<Tab>('overview')

  // Plant form state
  const [formOpen, setFormOpen] = useState(false)
  const [formData, setFormData] = useState<any>({
    name: '', latin_name: '', category_id: 1, price: 0, stock: 0,
    mood: 'calm', seasonal_month: '', is_featured: false, tags: '',
    description: '', image_svg: '', care_watering: '', care_light: '',
    care_humidity: '', care_temp: '', care_growth: '',
  })
  const [editingId, setEditingId] = useState<number | null>(null)
  const [saving, setSaving] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<AdminPlant | null>(null)
  const [customerSearch, setCustomerSearch] = useState('')
  const [customerPage, setCustomerPage] = useState(1)
  const [customerTotal, setCustomerTotal] = useState(0)

  // Admin create form
  const [adminFormOpen, setAdminFormOpen] = useState(false)
  const [adminForm, setAdminForm] = useState({ name: '', email: '', password: '', role: 'admin' })

  // Listen for toggle event from Navbar
  useEffect(() => {
    const handler = () => setIsOpen(v => !v)
    window.addEventListener('toggle-admin-panel', handler)
    return () => window.removeEventListener('toggle-admin-panel', handler)
  }, [])

  const fetchAll = () => {
    setLoading(true)
    const promises: Promise<any>[] = [
      apiFetch<DashboardStats>('/admin/stats'),
      apiFetch<{ plants: AdminPlant[] }>('/admin/plants'),
      apiFetch<{ orders: AdminOrder[] }>('/admin/orders'),
      apiFetch<{ contacts: AdminContact[] }>('/admin/contacts'),
      apiFetch<{ categories: AdminCategory[] }>('/admin/categories'),
    ]
    if (isSuperAdmin) {
      promises.push(
        apiFetch<{ admins: AdminUser[] }>('/admin/admins'),
        apiFetch<{ logs: AuditLog[] }>('/admin/audit-logs?limit=20'),
        apiFetch<RevenueData>('/admin/revenue'),
      )
    }
    Promise.all(promises)
      .then(([statsData, plantsData, ordersData, contactsData, catsData, ...rest]) => {
        setStats(statsData)
        setPlants(plantsData.plants)
        setOrders(ordersData.orders)
        setContacts(contactsData.contacts)
        setCategories(catsData.categories)
        if (isSuperAdmin && rest.length >= 3) {
          setAdmins(rest[0].admins)
          setAuditLogs(rest[1].logs)
          setRevenue(rest[2])
        }
      })
      .catch(err => console.error('Admin data fetch error:', err))
      .finally(() => setLoading(false))
  }

  const fetchCustomers = (page: number = customerPage, search: string = customerSearch) => {
    const params = new URLSearchParams({ page: String(page), limit: '20' })
    if (search) params.set('search', search)
    apiFetch<{ customers: AdminCustomer[]; pagination: { total: number } }>(`/admin/customers?${params}`)
      .then(d => { setCustomers(d.customers); setCustomerTotal(d.pagination.total) })
      .catch(() => {})
  }

  useEffect(() => {
    if (!isOpen) return
    fetchAll()
    if (isAdmin) fetchCustomers()
  }, [isOpen])

  const updateContactStatus = async (id: number, status: string) => {
    try {
      await apiFetch(`/admin/contacts/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }), headers: { 'Content-Type': 'application/json' } })
      setContacts(prev => prev.map(c => c.id === id ? { ...c, status } : c))
    } catch (err) { console.error('Failed to update contact status:', err) }
  }

  const updateOrderStatus = async (id: number, status: string) => {
    try {
      await apiFetch(`/admin/orders/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }), headers: { 'Content-Type': 'application/json' } })
      setOrders(prev => prev.map(o => o.id === id ? { ...o, status } : o))
    } catch (err) { console.error('Failed to update order status:', err) }
  }

  const openAddForm = () => {
    setFormData({ name: '', latin_name: '', category_id: 1, price: 0, stock: 0, mood: 'calm', seasonal_month: '', is_featured: false, tags: '', description: '', image_svg: '', care_watering: '', care_light: '', care_humidity: '', care_temp: '', care_growth: '' })
    setEditingId(null); setFormOpen(true)
  }

  const openEditForm = (plant: AdminPlant) => {
    setFormData({
      name: plant.name, latin_name: plant.latin_name || '', category_id: plant.category_id,
      price: Number(plant.price), stock: plant.stock, mood: plant.mood || 'calm',
      seasonal_month: plant.seasonal_month || '', is_featured: plant.is_featured,
      tags: (plant.tags || []).join(', '), description: plant.description || '',
      image_svg: plant.image_svg || '', care_watering: plant.care_watering || '',
      care_light: plant.care_light || '', care_humidity: plant.care_humidity || '',
      care_temp: plant.care_temp || '', care_growth: plant.care_growth || '',
    })
    setEditingId(plant.id); setFormOpen(true)
  }

  const savePlant = async () => {
    setSaving(true)
    try {
      const body = { ...formData, tags: formData.tags.split(',').map((t: string) => t.trim()).filter(Boolean), seasonal_month: formData.seasonal_month || null, is_featured: formData.is_featured }
      if (editingId) {
        await apiFetch(`/admin/plants/${editingId}`, { method: 'PUT', body: JSON.stringify(body), headers: { 'Content-Type': 'application/json' } })
      } else {
        await apiFetch('/admin/plants', { method: 'POST', body: JSON.stringify(body), headers: { 'Content-Type': 'application/json' } })
      }
      setFormOpen(false); fetchAll()
    } catch (err) { alert('Failed to save plant') } finally { setSaving(false) }
  }

  const confirmDelete = async () => {
    if (!deleteTarget) return
    try {
      await apiFetch(`/admin/plants/${deleteTarget.id}`, { method: 'DELETE' })
      setDeleteTarget(null); fetchAll()
    } catch (err: any) { alert(err.message || 'Failed to delete plant') }
  }

  const handleBanCustomer = async (id: number, ban: boolean) => {
    try {
      await apiFetch(`/admin/customers/${id}/ban`, { method: 'PATCH', body: JSON.stringify({ ban }), headers: { 'Content-Type': 'application/json' } })
      fetchCustomers()
    } catch (err: any) { alert(err.message) }
  }

  const handleDeleteCustomer = async (id: number) => {
    if (!confirm('Are you sure? This permanently deletes the customer account.')) return
    try {
      await apiFetch(`/admin/customers/${id}`, { method: 'DELETE' })
      fetchCustomers()
    } catch (err: any) { alert(err.message) }
  }

  const createAdmin = async () => {
    try {
      await apiFetch('/admin/admins', { method: 'POST', body: JSON.stringify(adminForm), headers: { 'Content-Type': 'application/json' } })
      setAdminFormOpen(false)
      const d = await apiFetch<{ admins: AdminUser[] }>('/admin/admins')
      setAdmins(d.admins)
    } catch (err: any) { alert(err.message) }
  }

  const deleteAdmin = async (id: number) => {
    if (!confirm('Delete this admin account?')) return
    try {
      await apiFetch(`/admin/admins/${id}`, { method: 'DELETE' })
      setAdmins(prev => prev.filter(a => a.id !== id))
    } catch (err: any) { alert(err.message) }
  }

  // Only show to admins
  if (!isAdmin) return null

  if (!isOpen) {
    return (
      <button className="admin-fab" onClick={() => setIsOpen(true)} aria-label="Open admin panel">
        🔧
      </button>
    )
  }

  const showTab = (tab: Tab, label: string) => {
    if (tab === 'admins' || tab === 'audit' || tab === 'revenue') {
      return isSuperAdmin ? (
        <button className={`admin-tab ${activeTab === tab ? 'active' : ''}`} onClick={() => setActiveTab(tab)}>{label}</button>
      ) : null
    }
    if (tab === 'reports') return isAdmin ? (
      <button className={`admin-tab ${activeTab === tab ? 'active' : ''}`} onClick={() => setActiveTab(tab)}>{label}</button>
    ) : null
    return (
      <button className={`admin-tab ${activeTab === tab ? 'active' : ''}`} onClick={() => setActiveTab(tab)}>{label}</button>
    )
  }

  return (
    <div className="admin-overlay" onClick={() => setIsOpen(false)}>
      <div className="admin-panel" onClick={e => e.stopPropagation()}>
        <div className="admin-header">
          <h2 className="admin-title">
            {isSuperAdmin ? '⭐ Super Admin' : '🔧 Admin'} Dashboard
          </h2>
          <div className="admin-user-info">
            <span className="admin-user-badge">{isSuperAdmin ? 'Super Admin' : 'Admin'}</span>
            <span>{user?.name}</span>
            <button className="admin-logout" onClick={logout}>Logout</button>
            <button className="admin-close-btn" onClick={() => setIsOpen(false)} aria-label="Close">✕</button>
          </div>
        </div>

        <div className="admin-tabs">
          {showTab('overview', '📊 Overview')}
          {showTab('products', '🌱 Products')}
          {showTab('orders', '📦 Orders')}
          {showTab('customers', '👥 Customers')}
          {showTab('contacts', '✉️ Messages')}
          {showTab('revenue', '💰 Revenue')}
          {showTab('admins', '🔐 Admins')}
          {showTab('audit', '📋 Audit')}
          {showTab('reports', '📄 Reports')}
        </div>

        <div className="admin-body">
          <div key={activeTab} className="page-enter">
          {/* ─── OVERVIEW ─── */}
          {activeTab === 'overview' && (
            <>
              <div className="admin-stats-grid reveal-stagger">
                <div className="admin-stat-card hover-lift reveal" style={{ '--i': 0 } as React.CSSProperties}>
                  <span className="admin-stat-icon">🌱</span>
                  <div className="admin-stat-value">{stats?.totalPlants ?? '-'}</div>
                  <div className="admin-stat-label">Products</div>
                </div>
                <div className="admin-stat-card hover-lift reveal" style={{ '--i': 1 } as React.CSSProperties}>
                  <span className="admin-stat-icon">📦</span>
                  <div className="admin-stat-value">{stats?.totalOrders ?? '-'}</div>
                  <div className="admin-stat-label">Orders</div>
                </div>
                <div className="admin-stat-card hover-lift reveal" style={{ '--i': 2 } as React.CSSProperties}>
                  <span className="admin-stat-icon">👤</span>
                  <div className="admin-stat-value">{stats?.totalCustomers ?? '-'}</div>
                  <div className="admin-stat-label">Customers</div>
                </div>
                <div className="admin-stat-card hover-lift reveal" style={{ '--i': 3 } as React.CSSProperties}>
                  <span className="admin-stat-icon">✉️</span>
                  <div className="admin-stat-value">{stats?.totalContacts ?? '-'}</div>
                  <div className="admin-stat-label">Messages</div>
                </div>
                <div className={`admin-stat-card hover-lift reveal ${(stats?.lowStock ?? 0) > 0 ? 'admin-stat-warn' : ''}`} style={{ '--i': 4 } as React.CSSProperties}>
                  <span className="admin-stat-icon">⚠️</span>
                  <div className="admin-stat-value">{stats?.lowStock ?? '-'}</div>
                  <div className="admin-stat-label">Low Stock</div>
                </div>
                {isSuperAdmin && revenue && (
                  <div className="admin-stat-card hover-lift reveal" style={{ '--i': 5 } as React.CSSProperties}>
                    <span className="admin-stat-icon">💰</span>
                    <div className="admin-stat-value">NPR {parseInt(revenue.summary.total_revenue).toLocaleString()}</div>
                    <div className="admin-stat-label">Total Revenue</div>
                  </div>
                )}
              </div>
              <div className="admin-quick-actions">
                <h3>Quick Actions</h3>
                <div className="admin-actions-grid">
                  <button className="admin-action-btn" onClick={() => setActiveTab('products')}>🌱 Manage Products</button>
                  <button className="admin-action-btn" onClick={() => setActiveTab('orders')}>📋 View Orders</button>
                  <button className="admin-action-btn" onClick={() => setActiveTab('customers')}>👥 Customers</button>
                  {isSuperAdmin && <button className="admin-action-btn" onClick={() => setActiveTab('revenue')}>💰 Revenue</button>}
                </div>
              </div>
            </>
          )}

          {/* ─── PRODUCTS ─── */}
          {activeTab === 'products' && (
            <div>
              <div className="admin-table-toolbar">
                <span className="admin-table-count">{plants.length} products</span>
                <button className="admin-btn-primary" onClick={openAddForm}>+ Add Product</button>
              </div>
              {loading ? <p className="admin-empty">Loading...</p> : (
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
                    {plants.map(p => (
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

          {/* ─── ORDERS ─── */}
          {activeTab === 'orders' && (
            <div>
              {loading ? <p className="admin-empty">Loading...</p> : orders.length === 0 ? (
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
                    {orders.map(o => (
                      <tr key={o.id}>
                        <td>#{o.id}</td>
                        <td>{o.user_name}<br /><small>{o.user_email}</small></td>
                        <td>NPR {Number(o.total).toLocaleString()}</td>
                        <td><span className={`admin-order-status admin-order-status--${o.status}`}>{o.status}</span></td>
                        <td>{new Date(o.order_date).toLocaleDateString()}</td>
                        <td>
                          <select className="admin-status-select" value={o.status} onChange={e => updateOrderStatus(o.id, e.target.value)}>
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

          {/* ─── CUSTOMERS ─── */}
          {activeTab === 'customers' && (
            <div>
              <div className="admin-table-toolbar">
                <span className="admin-table-count">{customerTotal} customers</span>
                <input className="admin-customer-search" placeholder="Search by name or email..." value={customerSearch}
                  onChange={e => { setCustomerSearch(e.target.value); setCustomerPage(1) }}
                  onKeyDown={e => { if (e.key === 'Enter') fetchCustomers(1, customerSearch) }} />
                <button className="admin-btn-primary" onClick={() => fetchCustomers(1, customerSearch)}>Search</button>
              </div>
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Orders</th>
                    <th>Spent</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {customers.map(c => (
                    <tr key={c.id} className={c.is_banned ? 'admin-row-warn' : ''}>
                      <td>{c.name}</td>
                      <td>{c.email}</td>
                      <td>{c.order_count}</td>
                      <td>NPR {Number(c.total_spent).toLocaleString()}</td>
                      <td>{c.is_banned ? '🚫 Banned' : '✅ Active'}</td>
                      <td>
                        <div className="admin-row-actions">
                          {c.is_banned ? (
                            <button className="admin-row-btn" onClick={() => handleBanCustomer(c.id, false)} title="Unban">🔓</button>
                          ) : (
                            <button className="admin-row-btn admin-row-btn--danger" onClick={() => handleBanCustomer(c.id, true)} title="Ban">🚫</button>
                          )}
                          {isSuperAdmin && (
                            <button className="admin-row-btn admin-row-btn--danger" onClick={() => handleDeleteCustomer(c.id)} title="Delete">🗑️</button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* ─── CONTACTS ─── */}
          {activeTab === 'contacts' && (
            <div>
              {loading ? <p className="admin-empty">Loading...</p> : contacts.length === 0 ? (
                <p className="admin-empty">No messages yet.</p>
              ) : (
                <ul className="admin-contacts-list">
                  {contacts.map(c => (
                    <li key={c.id} className={`admin-contact-item ${c.status === 'unread' ? 'admin-contact-unread' : ''}`}>
                      <div className="admin-contact-header">
                        <strong>{c.name}</strong>
                        <span className="admin-contact-email">{c.email}</span>
                        <span className={`admin-contact-status admin-contact-status--${c.status}`}>{c.status}</span>
                      </div>
                      <p className="admin-contact-message">{c.message}</p>
                      <div className="admin-contact-actions">
                        {c.status !== 'read' && <button className="admin-contact-btn" onClick={() => updateContactStatus(c.id, 'read')}>Mark Read</button>}
                        {c.status !== 'replied' && <button className="admin-contact-btn" onClick={() => updateContactStatus(c.id, 'replied')}>Mark Replied</button>}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {/* ─── REVENUE (super_admin only) ─── */}
          {activeTab === 'revenue' && isSuperAdmin && revenue && (
            <div>
              <div className="admin-stats-grid">
                <div className="admin-stat-card">
                  <span className="admin-stat-icon">💰</span>
                  <div className="admin-stat-value">NPR {parseInt(revenue.summary.total_revenue).toLocaleString()}</div>
                  <div className="admin-stat-label">Total Revenue</div>
                </div>
                <div className="admin-stat-card">
                  <span className="admin-stat-icon">📊</span>
                  <div className="admin-stat-value">{revenue.summary.total_orders}</div>
                  <div className="admin-stat-label">Orders</div>
                </div>
                <div className="admin-stat-card">
                  <span className="admin-stat-icon">📈</span>
                  <div className="admin-stat-value">NPR {parseInt(revenue.summary.avg_order_value).toLocaleString()}</div>
                  <div className="admin-stat-label">Avg Order</div>
                </div>
                <div className="admin-stat-card">
                  <span className="admin-stat-icon">👥</span>
                  <div className="admin-stat-value">{revenue.summary.unique_customers}</div>
                  <div className="admin-stat-label">Unique Customers</div>
                </div>
              </div>
              <h3 style={{ fontFamily: "'Playfair Display', serif", marginTop: 24, fontSize: 16 }}>Monthly Revenue (Last 12 Months)</h3>
              <table className="admin-table" style={{ marginTop: 12 }}>
                <thead>
                  <tr>
                    <th>Month</th>
                    <th>Revenue</th>
                    <th>Orders</th>
                  </tr>
                </thead>
                <tbody>
                  {revenue.monthly.map((m: any) => (
                    <tr key={m.month}>
                      <td>{new Date(m.month).toLocaleDateString('en-US', { year: 'numeric', month: 'long' })}</td>
                      <td>NPR {parseInt(m.revenue).toLocaleString()}</td>
                      <td>{m.orders}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* ─── ADMINS (super_admin only) ─── */}
          {activeTab === 'admins' && isSuperAdmin && (
            <div>
              <div className="admin-table-toolbar">
                <span className="admin-table-count">{admins.length} admin accounts</span>
                <button className="admin-btn-primary" onClick={() => setAdminFormOpen(true)}>+ Add Admin</button>
              </div>
              <table className="admin-table">
                <thead>
                  <tr><th>Name</th><th>Email</th><th>Role</th><th>Created</th><th>Actions</th></tr>
                </thead>
                <tbody>
                  {admins.map(a => (
                    <tr key={a.id}>
                      <td>{a.name}</td>
                      <td>{a.email}</td>
                      <td><span className="admin-order-status admin-order-status--confirmed">{a.role === 'super_admin' ? '⭐ Super Admin' : '🔧 Admin'}</span></td>
                      <td>{new Date(a.created_at).toLocaleDateString()}</td>
                      <td>
                        {user?.id !== a.id && (
                          <button className="admin-row-btn admin-row-btn--danger" onClick={() => deleteAdmin(a.id)} title="Remove">🗑️</button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* ─── AUDIT LOGS (super_admin only) ─── */}
          {activeTab === 'audit' && isSuperAdmin && (
            <div>
              <p className="admin-table-count" style={{ marginBottom: 12, display: 'block' }}>Recent activity across the system</p>
              <table className="admin-table">
                <thead>
                  <tr><th>Time</th><th>User</th><th>Action</th><th>Entity</th><th>Details</th></tr>
                </thead>
                <tbody>
                  {auditLogs.map(log => (
                    <tr key={log.id}>
                      <td style={{ fontSize: 11 }}>{new Date(log.created_at).toLocaleString()}</td>
                      <td>{log.user_name || log.user_email}</td>
                      <td><code style={{ background: 'var(--g50)', padding: '2px 6px', borderRadius: 4, fontSize: 11 }}>{log.action}</code></td>
                      <td>{log.entity_type ? `${log.entity_type}#${log.entity_id}` : '-'}</td>
                      <td style={{ fontSize: 11, maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {log.details ? JSON.stringify(log.details).slice(0, 60) : '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* ─── REPORTS ─── */}
          {activeTab === 'reports' && (
            <div>
              <p style={{ color: 'rgba(44,26,14,.5)', marginBottom: 16, fontSize: 14 }}>
                Download CSV reports for offline analysis.
              </p>
              <div className="admin-actions-grid">
                <a className="admin-action-btn" href="/api/admin/reports/export?type=orders"
                  onClick={e => { e.preventDefault(); window.open(`/api/admin/reports/export?type=orders&_t=${Date.now()}`) }}
                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  📦 Export Orders CSV
                </a>
                <a className="admin-action-btn" href="/api/admin/reports/export?type=products"
                  onClick={e => { e.preventDefault(); window.open(`/api/admin/reports/export?type=products&_t=${Date.now()}`) }}
                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  🌱 Export Products CSV
                </a>
              </div>
            </div>
          )}
          </div>
        </div>

        {/* ─── PLANT FORM MODAL ─── */}
        {formOpen && (
          <div className="admin-modal-overlay" onClick={() => setFormOpen(false)}>
            <div className="admin-modal" onClick={e => e.stopPropagation()}>
              <div className="admin-modal-header">
                <h3>{editingId ? 'Edit Product' : 'Add Product'}</h3>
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
                  <input value={formData.tags} onChange={e => setFormData({ ...formData, tags: e.target.value })} placeholder="e.g. Roses, Best Seller" />
                </div>
                <div className="admin-form-row">
                  <label>Description</label>
                  <textarea value={formData.description} onChange={e => setFormData({ ...formData, description: e.target.value })} rows={3} />
                </div>
                <div className="admin-form-row admin-form-row--half">
                  <div>
                    <label>Care: Watering</label>
                    <input value={formData.care_watering} onChange={e => setFormData({ ...formData, care_watering: e.target.value })} />
                  </div>
                  <div>
                    <label>Care: Light</label>
                    <input value={formData.care_light} onChange={e => setFormData({ ...formData, care_light: e.target.value })} />
                  </div>
                </div>
                <div className="admin-form-row admin-form-row--half">
                  <div>
                    <label>Care: Humidity</label>
                    <input value={formData.care_humidity} onChange={e => setFormData({ ...formData, care_humidity: e.target.value })} />
                  </div>
                  <div>
                    <label>Care: Temperature</label>
                    <input value={formData.care_temp} onChange={e => setFormData({ ...formData, care_temp: e.target.value })} />
                  </div>
                </div>
                <div className="admin-form-row">
                  <label>Growth Rate</label>
                  <input value={formData.care_growth} onChange={e => setFormData({ ...formData, care_growth: e.target.value })} />
                </div>
              </div>
              <div className="admin-modal-footer">
                <button className="admin-modal-cancel" onClick={() => setFormOpen(false)}>Cancel</button>
                <button className="admin-btn-primary" onClick={savePlant} disabled={saving || !formData.name}>
                  {saving ? 'Saving...' : editingId ? 'Update' : 'Create'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ─── DELETE CONFIRMATION ─── */}
        {deleteTarget && (
          <div className="admin-modal-overlay" onClick={() => setDeleteTarget(null)}>
            <div className="admin-modal admin-modal--small" onClick={e => e.stopPropagation()}>
              <div className="admin-modal-header">
                <h3>Delete "{deleteTarget.name}"?</h3>
                <button className="admin-modal-close" onClick={() => setDeleteTarget(null)}>✕</button>
              </div>
              <div className="admin-modal-body">
                <p>This cannot be undone.</p>
                {deleteTarget.stock > 0 && <p className="admin-delete-warn">⚠️ {deleteTarget.stock} items in stock.</p>}
              </div>
              <div className="admin-modal-footer">
                <button className="admin-modal-cancel" onClick={() => setDeleteTarget(null)}>Cancel</button>
                <button className="admin-btn-danger" onClick={confirmDelete}>Delete</button>
              </div>
            </div>
          </div>
        )}

        {/* ─── ADMIN CREATE MODAL ─── */}
        {adminFormOpen && (
          <div className="admin-modal-overlay" onClick={() => setAdminFormOpen(false)}>
            <div className="admin-modal admin-modal--small" onClick={e => e.stopPropagation()}>
              <div className="admin-modal-header">
                <h3>Add Admin Account</h3>
                <button className="admin-modal-close" onClick={() => setAdminFormOpen(false)}>✕</button>
              </div>
              <div className="admin-modal-body">
                <div className="admin-form-row">
                  <label>Name</label>
                  <input value={adminForm.name} onChange={e => setAdminForm({ ...adminForm, name: e.target.value })} />
                </div>
                <div className="admin-form-row">
                  <label>Email</label>
                  <input type="email" value={adminForm.email} onChange={e => setAdminForm({ ...adminForm, email: e.target.value })} />
                </div>
                <div className="admin-form-row">
                  <label>Password (min 6 chars)</label>
                  <input type="password" value={adminForm.password} onChange={e => setAdminForm({ ...adminForm, password: e.target.value })} />
                </div>
                <div className="admin-form-row">
                  <label>Role</label>
                  <select value={adminForm.role} onChange={e => setAdminForm({ ...adminForm, role: e.target.value })}>
                    <option value="admin">Admin</option>
                    <option value="super_admin">Super Admin</option>
                  </select>
                </div>
              </div>
              <div className="admin-modal-footer">
                <button className="admin-modal-cancel" onClick={() => setAdminFormOpen(false)}>Cancel</button>
                <button className="admin-btn-primary" onClick={createAdmin} disabled={!adminForm.name || !adminForm.email || adminForm.password.length < 6}>
                  Create Admin
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
