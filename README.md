# Nudge + UnMocked Pro

Unified study activation and mock testing workspace combining **Nudge** (Next.js 15 App Router Layer 1) with **UnMocked Pro** (`unmocked-pro/`, Express + React/Vite mock engine) over one shared SQLite database and HTTP gateway.

## Architecture

- **Nudge (`/`):** Warm-up engine, live 65:35 Study Hub timer & agenda, daily IMAP brief sync, and the dual-pane **SSC CGL Tier 2 Maths Syllabus Navigator** (`6` modules, `32` topics, `265` tagged question types).
- **UnMocked Pro (`/home`, `/test*`, `/review*`, `/quiz-duel*`):** Full mock test generator, multiplayer study rooms, daily briefs, and analytics served on the same auth session and shared `unmocked.db`.
- **Unified Gateway (`scripts/unified-gateway.js`):** Single entry server on port `3000` routing `/`, `/_next/*`, `/api/nudge/*` to Nudge (`3002`) and `/home`, `/api/*`, WebSockets to UnMocked Pro (`3001`).

## Setup & Local Run

```bash
# 1. Install dependencies (root + integrated UnMocked Pro)
npm install
npm install --prefix unmocked-pro/backend
npm install --prefix unmocked-pro/frontend

# 2. Configure environment variables
cp .env.example .env

# 3. Build both frontends
npm run build
npm run build --prefix unmocked-pro/frontend

# 4. Start the unified gateway at http://localhost:3000
npm run start:unified
```

See [EC2_PM2_DEPLOY.md](./EC2_PM2_DEPLOY.md) for production deployment with PM2 and Nginx.
