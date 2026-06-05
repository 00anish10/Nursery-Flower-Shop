import { useEffect, useState, useCallback } from 'react'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { CartProvider } from './hooks/CartContext'
import { AuthProvider } from './hooks/AuthContext'
import { apiFetch } from './hooks/useApi'
import type { Plant, Workshop, Review, SubscriptionPlan } from './hooks/types'

import CustomCursor from './components/CustomCursor'
import Navbar from './components/Navbar'
import Hero from './components/Hero'
import MarqueeStrip from './components/MarqueeStrip'
import LivingCollection from './components/LivingCollection'
import ARVisualizer from './components/ARVisualizer'
import ShopByMood from './components/ShopByMood'
import BloomTimeline from './components/BloomTimeline'
import Workshops from './components/Workshops'
import CareDNA from './components/CareDNA'
import SubscriptionBoxes from './components/SubscriptionBoxes'
import Testimonials from './components/Testimonials'
import NewsletterSignup from './components/NewsletterSignup'
import Footer from './components/Footer'
import BackToTop from './components/BackToTop'
import FreshBouquets from './components/FreshBouquets'
import LoginPage from './components/LoginPage'
import RegisterPage from './components/RegisterPage'
import ShopPage from './components/ShopPage'
import CheckoutPage from './components/CheckoutPage'
import AccountProfile from './components/AccountProfile'
import AccountOrders from './components/AccountOrders'
import AccountSubscriptions from './components/AccountSubscriptions'
import InfoPage, { PAGE_CONTENT } from './components/InfoPage'

function HomePage() {
  const [plants, setPlants] = useState<Plant[]>([])
  const [featured, setFeatured] = useState<Plant[]>([])
  const [workshops, setWorkshops] = useState<Workshop[]>([])
  const [reviews, setReviews] = useState<Review[]>([])
  const [plans, setPlans] = useState<SubscriptionPlan[]>([])
  const [moodCounts, setMoodCounts] = useState<Record<string, number>>({})
  const [bouquets, setBouquets] = useState<Plant[]>([])
  const [loading, setLoading] = useState(true)
  const [homeError, setHomeError] = useState('')

  const fetchData = useCallback(async () => {
    setLoading(true)
    try {
      const [p, f, w, r, pl, bouquetsData, giftData] = await Promise.all([
        apiFetch<{ plants: Plant[] }>('/plants?limit=50').then((d) => d.plants),
        apiFetch<Plant[]>('/plants/featured'),
        apiFetch<Workshop[]>('/workshops/upcoming'),
        apiFetch<Review[]>('/reviews'),
        apiFetch<SubscriptionPlan[]>('/subscriptions/plans'),
        apiFetch<{ plants: Plant[] }>('/plants?category=bouquets&limit=50').then((d) => d.plants || []),
        apiFetch<{ plants: Plant[] }>('/plants?category=gift-sets&limit=50').then((d) => d.plants || []),
      ])
      setPlants(p)
      setFeatured(f)
      setWorkshops(w)
      setReviews(r)
      setPlans(pl)
      setBouquets([...bouquetsData, ...giftData])

      const counts: Record<string, number> = {}
      p.forEach((plant) => {
        const mood = plant.mood || 'other'
        counts[mood] = (counts[mood] || 0) + 1
      })
      setMoodCounts(counts)
    } catch (err) {
      console.error('HomePage data fetch error:', err)
      setHomeError(err instanceof Error ? err.message : 'Failed to load data')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchData() }, [fetchData])

  useEffect(() => {
    const animationSelectors = '.reveal, .reveal-left, .reveal-right, .reveal-scale'
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) entry.target.classList.add('visible')
        })
      },
      { threshold: 0.12 }
    )
    document.querySelectorAll(animationSelectors).forEach((el) => observer.observe(el))

    const careObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const fills = entry.target.querySelectorAll('.care-bar-fill')
            fills.forEach((fill) => {
              const el = fill as HTMLElement
              el.style.width = (el.dataset.width || '0') + '%'
            })
          }
        })
      },
      { threshold: 0.25 }
    )
    const careSection = document.getElementById('care-dna')
    if (careSection) careObserver.observe(careSection)

    return () => { observer.disconnect(); careObserver.disconnect() }
  }, [loading])

  return (
    <>
      <CustomCursor />
      <Navbar />
      {homeError && (
        <div style={{ background: 'var(--terra)', color: '#fff', textAlign: 'center', padding: '12px 24px', fontSize: 14 }}>
          ⚠️ {homeError}
        </div>
      )}
      <div id="hero"><Hero /></div>
      <MarqueeStrip />
      <div id="shop">
        <LivingCollection plants={featured.length > 0 ? featured : plants.slice(0, 4)} loading={loading} />
      </div>
      <ARVisualizer />
      <FreshBouquets bouquets={bouquets} loading={loading} />
      <div id="collections"><ShopByMood moodCounts={moodCounts} /></div>
      <BloomTimeline currentMonth={new Date().getMonth()} />
      <div id="workshops"><Workshops workshops={workshops} loading={loading} /></div>
      <div id="care"><CareDNA /></div>
      <SubscriptionBoxes plans={plans} loading={loading} />
      <div id="about"><Testimonials reviews={reviews} loading={loading} /></div>
      <NewsletterSignup />
      <Footer />
      <BackToTop />
    </>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <CartProvider>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/shop" element={<ShopPage />} />
            <Route path="/checkout" element={<CheckoutPage />} />
            <Route path="/account/profile" element={<AccountProfile />} />
            <Route path="/account/orders" element={<AccountOrders />} />
            <Route path="/account/subscriptions" element={<AccountSubscriptions />} />
            {Object.entries(PAGE_CONTENT).map(([slug, page]) => (
              <Route key={slug} path={`/info/${slug}`} element={<InfoPage title={page.title} content={page.content} />} />
            ))}
            <Route path="*" element={<HomePage />} />
          </Routes>
        </CartProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}
