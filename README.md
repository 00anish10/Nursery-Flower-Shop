# Bloom & Roots — Nursery & Flower Shop

A full-stack e-commerce web application for a premium nursery and flower shop built with React, TypeScript, Express, and PostgreSQL.

## Tech Stack

| Layer    | Technology                                      |
|----------|-------------------------------------------------|
| Frontend | React 18, TypeScript, Vite, react-router-dom v7 |
| Backend  | Node.js, Express, TypeScript, JWT               |
| Database | PostgreSQL 16 (Docker), pg, bcryptjs            |
| Auth     | JWT (7-day expiry), bcrypt (12 rounds)          |
| Security | Helmet, CORS, rate limiting, express-validator  |

## Features

- **Plant Catalog** — Browse by mood, category, season, with search & filter
- **AR Visualizer** — Mock AR preview section for phone-based plant placement
- **Subscription Boxes** — 3 tiers (Seed/Bloom/Garden) with monthly delivery
- **Workshops** — Live & upcoming events with registration and seat management
- **Cart & Checkout** — Guest and authenticated cart with stock validation
- **Order Management** — Transactional orders with FOR UPDATE row locking
- **User Auth** — JWT-based registration/login, admin role management
- **Admin Dashboard** — Stats overview, contact messages, quick actions
- **Custom Cursor** — SVG leaf cursor with lerp trail (respects prefers-reduced-motion)
- **Responsive Design** — Full mobile/tablet/desktop with hamburger menu
- **Accessibility** — ARIA labels, keyboard nav, focus-visible outlines, skip-to-content
- **Animations** — Morphing blobs, floating petals, scroll reveals, marquee, skeleton loaders



### 1. Start Database

```bash
npm run db:up
```

### 2. Install Dependencies

```bash
cd backend && npm install
cd ../frontend && npm install
cd ..
npm install   # root (for concurrently)
```

### 3. Seed Database

```bash
npm run seed
```

### 4. Start Development

```bash
npm run dev
```

This starts both backend (`:3001`) and frontend (`:5173`) concurrently.

### 5. Open App

[http://localhost:5173](http://localhost:5173)

## Demo Accounts

| Role     | Email                   | Password     |
|----------|-------------------------|--------------|
| Customer | demo@bloomroots.com     | demo123456   |
| Admin    | admin@bloomroots.com    | demo123456   |

## Design System

- **Colors**: --g900 (darkest green) through --g50 (lightest), --bark (brown), --terra (terracotta), --cream, --fog
- **Fonts**: Playfair Display (headings), DM Sans (body), Caveat (accents)
- **Animations**: morph, float, petal, marquee, fadeInUp, scaleIn, shimmer (skeleton)
- **Breakpoints**: 1200px, 1024px, 768px, 480px

## License

MIT
