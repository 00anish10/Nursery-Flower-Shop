import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { apiFetch } from '../hooks/useApi'
import { useCart } from '../hooks/CartContext'
import { useAuth } from '../hooks/AuthContext'
import type { Plant } from '../hooks/types'
import CustomCursor from './CustomCursor'
import Navbar from './Navbar'
import Footer from './Footer'
import BackToTop from './BackToTop'

interface Category {
  id: number
  name: string
  slug: string
  plant_count: number
}

const categoryGroups = [
  { label: 'All', slug: '' },
  { label: '🌱 Plants', slug: '' },
  { label: '💐 Bouquets', slug: 'bouquets' },
  { label: '🎁 Gift Sets', slug: 'gift-sets' },
  { label: '🏡 Indoor', slug: 'indoor' },
  { label: '🌿 Outdoor', slug: 'outdoor' },
  { label: '🌟 Featured', slug: '' },
]

export default function ShopPage() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const { addToCart } = useCart()
  const { isAuthenticated } = useAuth()

  const [allPlants, setAllPlants] = useState<Plant[]>([])
  const [loading, setLoading] = useState(true)
  const [activeCategory, setActiveCategory] = useState(searchParams.get('category') || '')
  const [search, setSearch] = useState(searchParams.get('search') || '')
  const [debouncedSearch, setDebouncedSearch] = useState(search)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [total, setTotal] = useState(0)
  const [sort, setSort] = useState('name')
  const [order, setOrder] = useState('asc')
  const [moodFilter, setMoodFilter] = useState('')
  const [error, setError] = useState('')
  const [addedIds, setAddedIds] = useState<Set<number>>(new Set())

  const limit = 100

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 300)
    return () => clearTimeout(timer)
  }, [search])

  const fetchProducts = async () => {
    setLoading(true)
    setError('')
    try {
      const params = new URLSearchParams()
      params.set('limit', String(limit))
      params.set('page', String(page))
      params.set('sort', sort)
      params.set('order', order)
      if (activeCategory) params.set('category', activeCategory)
      if (debouncedSearch) params.set('search', debouncedSearch)
      if (moodFilter) params.set('mood', moodFilter)

      const data = await apiFetch<{ plants: Plant[]; pagination: { total: number; totalPages: number } }>(`/plants?${params}`)
      setAllPlants(data.plants)
      setTotal(data.pagination.total)
      setTotalPages(data.pagination.totalPages)
    } catch (err: any) {
      console.error('Shop fetch error:', err)
      setError(err.message || 'Failed to load products. Is the server running?')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchProducts()
  }, [page, activeCategory, sort, order, moodFilter, debouncedSearch])

  useEffect(() => {
    const category = searchParams.get('category') || ''
    const searchTerm = searchParams.get('search') || ''
    setActiveCategory(category)
    setSearch(searchTerm)
    setDebouncedSearch(searchTerm)
    setPage(1)
  }, [searchParams])

  const handleCategoryClick = (slug: string) => {
    setActiveCategory(slug)
    setPage(1)
    const params = new URLSearchParams()
    if (slug) params.set('category', slug)
    setSearchParams(params)
  }

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    setDebouncedSearch(search)
    const params = new URLSearchParams()
    if (activeCategory) params.set('category', activeCategory)
    if (search) params.set('search', search)
    setSearchParams(params)
    setPage(1)
  }

  const handleAddToCart = async (plantId: number) => {
    if (!isAuthenticated) { navigate('/login', { state: { from: '/shop' } }); return }
    try {
      await addToCart(plantId)
      setAddedIds((prev) => new Set(prev).add(plantId))
      setTimeout(() => setAddedIds((prev) => { const next = new Set(prev); next.delete(plantId); return next }), 1500)
    } catch {
      // error handled by CartContext
    }
  }

  const isBouquetOrGift = (p: Plant) =>
    p.category_slug === 'bouquets' || p.category_slug === 'gift-sets'

  return (
    <div className="shop-layout">
      <CustomCursor />
      <Navbar />
      <main className="shop-page page-enter">
        <div className="shop-hero">
          <div className="section-tag">✦ Bloom & Roots</div>
          <h1 className="shop-title">Discover Our <span className="italic terra">Collection</span></h1>
          <p className="shop-subtitle">{total} plants, bouquets & gift sets — all handcrafted with love.</p>
        </div>

        <div className="shop-controls">
          <div className="shop-filters">
            <button
              className={`shop-filter-btn ${activeCategory === '' && !moodFilter ? 'active' : ''}`}
              onClick={() => { handleCategoryClick(''); setMoodFilter('') }}
            >
              🌿 All
            </button>
            <button
              className={`shop-filter-btn ${activeCategory === 'bouquets' ? 'active' : ''}`}
              onClick={() => handleCategoryClick('bouquets')}
            >
              💐 Bouquets
            </button>
            <button
              className={`shop-filter-btn ${activeCategory === 'gift-sets' ? 'active' : ''}`}
              onClick={() => handleCategoryClick('gift-sets')}
            >
              🎁 Gift Sets
            </button>
            <button
              className={`shop-filter-btn ${activeCategory === 'indoor' ? 'active' : ''}`}
              onClick={() => handleCategoryClick('indoor')}
            >
              🏡 Indoor
            </button>
            <button
              className={`shop-filter-btn ${activeCategory === 'outdoor' ? 'active' : ''}`}
              onClick={() => handleCategoryClick('outdoor')}
            >
              🌿 Outdoor
            </button>
            <button
              className={`shop-filter-btn ${activeCategory === 'flowering' ? 'active' : ''}`}
              onClick={() => handleCategoryClick('flowering')}
            >
              🌸 Flowering
            </button>
            <button
              className={`shop-filter-btn ${activeCategory === 'succulents' ? 'active' : ''}`}
              onClick={() => handleCategoryClick('succulents')}
            >
              🌵 Succulents
            </button>
            <button
              className={`shop-filter-btn ${activeCategory === 'rare-exotic' ? 'active' : ''}`}
              onClick={() => handleCategoryClick('rare-exotic')}
            >
              ✨ Rare
            </button>
          </div>

          <div className="shop-controls-row">
            <form className="shop-search" onSubmit={handleSearch}>
              <input
                type="text"
                placeholder="Search products..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="shop-search-input"
              />
              <button type="submit" className="shop-search-btn">🔍</button>
            </form>

            <select className="shop-sort" value={`${sort}-${order}`} onChange={(e) => {
              const [s, o] = e.target.value.split('-')
              setSort(s)
              setOrder(o)
            }}>
              <option value="name-asc">Name A–Z</option>
              <option value="name-desc">Name Z–A</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="created_at-desc">Newest First</option>
            </select>
          </div>
        </div>

        <div className="shop-results-info">
          {debouncedSearch && <span>Search: "<strong>{debouncedSearch}</strong>" · </span>}
          <span>{total} product{total !== 1 ? 's' : ''} found</span>
        </div>

        {loading ? (
          <div className="shop-grid">
            {Array.from({ length: 12 }).map((_, i) => (
              <div key={i} className="shop-card skeleton">
                <div className="skeleton-pulse" style={{ height: 220 }} />
                <div className="shop-card-body">
                  <div className="skeleton-pulse" style={{ height: 18, width: '70%', marginBottom: 8 }} />
                  <div className="skeleton-pulse" style={{ height: 14, width: '40%' }} />
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="empty-state shop-empty">
            <span className="empty-icon">⚠️</span>
            <p>{error}</p>
          </div>
        ) : allPlants.length === 0 ? (
          <div className="empty-state shop-empty">
            <span className="empty-icon">🔍</span>
            <p>No products found. Try a different category or search term.</p>
            {activeCategory && <button className="btn btn-outline-sm" onClick={() => handleCategoryClick('')} style={{ marginTop: 16 }}>View All Products →</button>}
          </div>
        ) : (
          <>
            <div className="shop-grid">
              {allPlants.map((p) => (
                <div key={p.id} className={`shop-card${isBouquetOrGift(p) ? ' shop-card--floral' : ''}`}>
                  <div className="shop-card-bg">
                    <div className="shop-card-emoji">
                      {isBouquetOrGift(p) ? '💐' : '🌱'}
                    </div>
                    {p.is_featured && <span className="shop-card-badge">Featured</span>}
                    {p.stock < 5 && <span className="shop-card-badge shop-card-badge--low">Low Stock</span>}
                    {p.tags?.includes('Same-Day Delivery') && (
                      <span className="shop-card-badge shop-card-badge--delivery">Same-Day</span>
                    )}
                  </div>
                  <div className="shop-card-body">
                    <h3 className="shop-card-name">{p.name}</h3>
                    {p.category_name && (
                      <span className="shop-card-category">{p.category_name}</span>
                    )}
                    <div className="shop-card-stock">
                      <div className={`shop-card-stock-bar${p.stock < 5 ? ' low' : ''}${p.stock === 0 ? ' empty' : ''}`} style={{ width: `${Math.min(100, (p.stock / 50) * 100)}%` }} />
                      <span className="shop-card-stock-label">
                        {p.stock === 0 ? 'Out of stock' : `${p.stock} in stock`}
                      </span>
                    </div>
                    {p.tags && p.tags.length > 0 && (
                      <div className="shop-card-tags">
                        {p.tags.slice(0, 3).map(t => (
                          <span key={t} className="shop-card-tag">{t}</span>
                        ))}
                      </div>
                    )}
                    <div className="shop-card-footer">
                      <span className="shop-card-price">
                        NPR {Number(p.price).toLocaleString()}
                      </span>
                      <button
                        className={`shop-card-add${addedIds.has(p.id) ? ' added' : ''}${p.stock === 0 ? ' disabled' : ''}`}
                        onClick={() => handleAddToCart(p.id)}
                        disabled={p.stock === 0}
                        aria-label={`Add ${p.name} to cart`}
                      >
                        {p.stock === 0 ? 'Out' : addedIds.has(p.id) ? '✓' : '+ Add'}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {totalPages > 1 && (
              <div className="shop-pagination">
                <button
                  className="shop-page-btn"
                  disabled={page <= 1}
                  onClick={() => setPage(p => p - 1)}
                >
                  ← Prev
                </button>
                <span className="shop-page-info">Page {page} of {totalPages}</span>
                <button
                  className="shop-page-btn"
                  disabled={page >= totalPages}
                  onClick={() => setPage(p => p + 1)}
                >
                  Next →
                </button>
              </div>
            )}
          </>
        )}
      </main>
      <Footer />
      <BackToTop />
    </div>
  )
}
