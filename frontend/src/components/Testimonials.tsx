import type { Review } from '../hooks/types'

interface TestimonialsProps {
  reviews: Review[]
  loading: boolean
}

function Stars({ rating }: { rating: number }) {
  return (
    <span className="review-stars" aria-label={`${rating} out of 5 stars`}>
      {'★'.repeat(Math.min(rating, 5))}{'☆'.repeat(Math.max(0, 5 - rating))}
    </span>
  )
}

export default function Testimonials({ reviews, loading }: TestimonialsProps) {
  if (loading) {
    return (
      <section className="section reviews-section reveal">
        <div className="section-tag">✦ Real stories</div>
        <h2 className="section-title">What our Plant Parents say</h2>
        <div className="reviews-track-container">
          <div className="reviews-track">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="review-card skeleton" style={{ minWidth: 340, height: 200 }}>
                <div className="skeleton-pulse" />
              </div>
            ))}
          </div>
        </div>
      </section>
    )
  }

  if (reviews.length === 0) {
    return (
      <section className="section reviews-section reveal">
        <div className="section-tag">✦ Real stories</div>
        <h2 className="section-title">What our Plant Parents say</h2>
        <div className="empty-state">
          <span className="empty-icon">💬</span>
          <p>No reviews yet. Be the first to share your experience!</p>
        </div>
      </section>
    )
  }

  const allReviews = [...reviews, ...reviews]

  return (
    <section className="section reviews-section reveal">
      <div className="section-tag">✦ Real stories</div>
      <h2 className="section-title">What our Plant Parents say</h2>
      <div className="reviews-track-container">
        <div
          className="reviews-track"
          onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.animationPlayState = 'paused' }}
          onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.animationPlayState = 'running' }}
          onFocus={(e) => { (e.currentTarget as HTMLElement).style.animationPlayState = 'paused' }}
          onBlur={(e) => { (e.currentTarget as HTMLElement).style.animationPlayState = 'running' }}
          role="region"
          aria-label="Customer reviews"
          aria-roledescription="carousel"
        >
          {allReviews.map((r, i) => {
            const initials = r.reviewer_initials || r.reviewer_name?.split(' ').map((s: string) => s[0]).join('').substring(0, 2) || '?'
            const name = r.reviewer_name || 'Anonymous'
            return (
              <div key={`${r.id}-${i}`} className="review-card" tabIndex={0} aria-label={`Review by ${name}`}>
                <Stars rating={r.rating || 5} />
                <p className="review-text">{r.content}</p>
                <div className="review-author">
                  <div className="review-avatar" style={{ background: r.avatar_bg || '#d8f3dc' }}>
                    {initials}
                  </div>
                  <div>
                    <div className="review-name">{name}</div>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
