import { useState, FormEvent } from 'react'
import { apiFetch } from '../hooks/useApi'

export default function NewsletterSignup() {
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle')
  const [message, setMessage] = useState('')

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!email) return
    setStatus('loading')
    try {
      const data = await apiFetch<{ message: string }>('/newsletter/subscribe', {
        method: 'POST',
        body: JSON.stringify({ email }),
      })
      setMessage(data.message)
      setStatus('success')
      setEmail('')
    } catch (err: any) {
      setMessage(err.message)
      setStatus('error')
    }
  }

  return (
    <div className="newsletter-section">
      <div className="newsletter-inner reveal">
        <div className="newsletter-icon">🌱</div>
        <h2 className="newsletter-title">Join the Bloom Community</h2>
        <p className="newsletter-desc">
          Get plant care tips, exclusive offers, and new arrival alerts straight to your inbox.
        </p>
        <form className="newsletter-form" onSubmit={handleSubmit}>
          <input
            type="email"
            placeholder="Enter your email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="newsletter-input"
            aria-label="Email for newsletter"
          />
          <button
            type="submit"
            className="btn btn-primary newsletter-btn"
            disabled={status === 'loading'}
          >
            {status === 'loading' ? 'Subscribing...' : 'Subscribe'}
          </button>
        </form>
        {status === 'success' && (
          <p className="newsletter-message success">{message}</p>
        )}
        {status === 'error' && (
          <p className="newsletter-message error">{message}</p>
        )}
      </div>
    </div>
  )
}
