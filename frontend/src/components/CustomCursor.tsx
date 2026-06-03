import { useEffect, useRef } from 'react'

export default function CustomCursor() {
  const cursorRef = useRef<HTMLDivElement>(null)
  const trailRef = useRef<HTMLDivElement>(null)
  const posRef = useRef({ mx: 0, my: 0, tx: 0, ty: 0 })

  useEffect(() => {
    const cursor = cursorRef.current
    const trail = trailRef.current
    if (!cursor || !trail) return

    document.body.classList.add('custom-cursor-active')

    const onMove = (e: MouseEvent) => {
      posRef.current.mx = e.clientX
      posRef.current.my = e.clientY
      cursor.style.left = e.clientX - 10 + 'px'
      cursor.style.top = e.clientY - 10 + 'px'
    }

    document.addEventListener('mousemove', onMove)

    const interval = setInterval(() => {
      const p = posRef.current
      p.tx += (p.mx - p.tx) * 0.15
      p.ty += (p.my - p.ty) * 0.15
      trail.style.left = p.tx - 4 + 'px'
      trail.style.top = p.ty - 4 + 'px'
    }, 16)

    const interactive = document.querySelectorAll(
      'a, button, .plant-card, .mood-card, .event-card, .sub-card, .timeline-item'
    )
    const onEnter = () => {
      cursor.style.transform = 'scale(1.8)'
    }
    const onLeave = () => {
      cursor.style.transform = 'scale(1)'
    }
    interactive.forEach((el) => {
      el.addEventListener('mouseenter', onEnter)
      el.addEventListener('mouseleave', onLeave)
    })

    return () => {
      document.body.classList.remove('custom-cursor-active')
      document.removeEventListener('mousemove', onMove)
      clearInterval(interval)
      interactive.forEach((el) => {
        el.removeEventListener('mouseenter', onEnter)
        el.removeEventListener('mouseleave', onLeave)
      })
    }
  }, [])

  return (
    <>
      <div
        ref={cursorRef}
        id="cursor"
        style={{
          position: 'fixed',
          zIndex: 9999,
          pointerEvents: 'none',
          transition: 'transform .15s',
          width: 20,
          height: 20,
        }}
      >
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
          <path
            d="M10 2C10 2 4 8 4 12C4 15.31 6.69 18 10 18C13.31 18 16 15.31 16 12C16 8 10 2 10 2Z"
            fill="#2d6a4f"
          />
          <circle cx="10" cy="12" r="3" fill="#e9c46a" />
        </svg>
      </div>
      <div
        ref={trailRef}
        id="cursor-trail"
        style={{
          position: 'fixed',
          width: 8,
          height: 8,
          borderRadius: '50%',
          background: '#40916c',
          opacity: 0.5,
          zIndex: 9998,
          pointerEvents: 'none',
          transition: 'all .08s',
        }}
      />
    </>
  )
}
