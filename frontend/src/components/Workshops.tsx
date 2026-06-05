import type { Workshop } from '../hooks/types'
import { useAuth } from '../hooks/AuthContext'
import { useNavigate } from 'react-router-dom'
import { apiFetch } from '../hooks/useApi'
import { useState } from 'react'

interface WorkshopsProps {
  workshops: Workshop[]
  loading: boolean
}

function getStatusStyle(status: string) {
  switch (status) {
    case 'LIVE': return 'live'
    case 'Upcoming': return 'upcoming'
    case 'Monthly': return 'monthly'
    default: return 'upcoming'
  }
}

export default function Workshops({ workshops, loading }: WorkshopsProps) {
  const { isAuthenticated } = useAuth()
  const navigate = useNavigate()
  const [registering, setRegistering] = useState<number | null>(null)

  const handleRegister = async (workshopId: number) => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: '/workshops' } })
      return
    }
    setRegistering(workshopId)
    try {
      await apiFetch(`/workshops/${workshopId}/register`, { method: 'POST' })
      alert('Registered! Check your email for details.')
    } catch (err: any) {
      alert(err.message || 'Registration failed')
    } finally {
      setRegistering(null)
    }
  }
  if (loading) {
    return (
      <section className="section workshops-section reveal">
        <div className="section-header-row">
          <div>
            <div className="section-tag" style={{ color: '#74c69d' }}>✦ Join our community</div>
            <h2 className="section-title" style={{ color: '#fff' }}>
              Workshops & <span className="italic g300">Live Events</span>
            </h2>
          </div>
        </div>
        <div className="events-grid">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="event-card skeleton">
              <div className="skeleton-pulse" style={{ height: 180 }} />
            </div>
          ))}
        </div>
      </section>
    )
  }

  if (workshops.length === 0) {
    return (
      <section className="section workshops-section reveal">
        <div className="section-header-row">
          <div>
            <div className="section-tag" style={{ color: '#74c69d' }}>✦ Join our community</div>
            <h2 className="section-title" style={{ color: '#fff' }}>
              Workshops & <span className="italic g300">Live Events</span>
            </h2>
          </div>
        </div>
        <div className="empty-state" style={{ color: '#fff' }}>
          <span className="empty-icon">🎪</span>
          <p>No upcoming workshops. Check back soon!</p>
        </div>
      </section>
    )
  }

  return (
    <section className="section workshops-section reveal">
      <div className="section-header-row">
        <div>
          <div className="section-tag" style={{ color: '#74c69d' }}>
            ✦ Join our community
          </div>
          <h2 className="section-title" style={{ color: '#fff' }}>
            Workshops & <span className="italic g300">Live Events</span>
          </h2>
        </div>
        <button className="btn btn-outline-light" onClick={() => navigate('/workshops')}>All Events →</button>
      </div>
      <div className="events-grid reveal-stagger">
        {workshops.map((ev, i) => (
          <div
            key={ev.id}
            className="event-card reveal-scale"
            style={{ '--i': i } as React.CSSProperties}
            tabIndex={0}
            role="article"
            aria-label={`${ev.status}: ${ev.title}`}
          >
            <div className={`event-badge ${getStatusStyle(ev.status)}`}>
              {ev.status === 'LIVE' && <span className="badge-pulse" />}
              {ev.status === 'LIVE' ? 'LIVE' : ev.time || ev.status}
            </div>
            <h3 className="event-title">{ev.title}</h3>
            <div className="event-meta">
              {ev.duration && <span>⏱ {ev.duration}</span>}
              {ev.location && <span>📍 {ev.location}</span>}
              {ev.is_free && <span>💚 Free</span>}
              {ev.seats_available !== null && ev.seats_available !== undefined && (
                <span>🪑 {ev.seats_available} seats left</span>
              )}
              {ev.viewer_count > 0 && <span>👥 {ev.viewer_count} watching</span>}
            </div>
            <div className="event-host">
              <div className="event-avatar" style={{ background: ev.host_color }}>
                {ev.host_initials}
              </div>
              <div>
                <div className="event-host-name">{ev.host_name}</div>
                <div className="event-host-role">{ev.host_role}</div>
              </div>
            </div>
            {ev.status === 'LIVE' && (
              <div className="event-viewers">
                {['🌸', '🌿', '🍀', '🌺'].map((v, j) => (
                  <span key={j} className="viewer-avatar" style={{ marginLeft: j === 0 ? 0 : -6 }}>
                    {v}
                  </span>
                ))}
                <span className="viewer-count">{ev.viewer_count} people watching</span>
              </div>
            )}
            <button className={`event-cta ${ev.status === 'LIVE' ? 'live-cta' : ''}`} onClick={() => handleRegister(ev.id)} disabled={registering === ev.id}>
              {registering === ev.id
                ? 'Registering...'
                : ev.status === 'LIVE'
                ? 'Join Live Workshop →'
                : ev.is_free
                  ? 'RSVP Free →'
                  : ev.has_kit
                    ? `Book + Kit · NPR ${(ev.kit_price || ev.price || 0).toLocaleString()}`
                    : `Reserve · NPR ${(ev.price || 0).toLocaleString()}`
              }
            </button>
          </div>
        ))}
      </div>
    </section>
  )
}
