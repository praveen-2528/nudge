# Nudge + UnMocked Pro

Single-server study activation and mock testing platform running **Nudge** (`/` — Study Launchpad, 3D Bamboo/Sky Scene, Notes & Checklists, 566-subtype Syllabus Tray, Daily Brief) and **UnMocked Pro** (`/home`, `/test*`, `/chess`, `/study-room*`, `/admin`) inside **one unified Express + Socket.IO backend** serving the Vite React frontend over one shared SQLite (`unmocked.db`) database.

## Setup & Local Run

```bash
# 1. Install backend + frontend dependencies
npm run install:all

# 2. Configure environment variables
cp .env.example .env

# 3. Typecheck and build the Vite frontend bundle
npm run build:all

# 4. Start the single unified server on http://localhost:3000 (or PORT in .env)
npm start
```

See [EC2_PM2_DEPLOY.md](./EC2_PM2_DEPLOY.md) for single-process PM2 + optional Nginx/SSL deployment and one-time `/upload-db` migration.
