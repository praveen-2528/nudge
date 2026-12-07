# Hosting Nudge + UnMocked Pro Together on AWS EC2 with PM2

This setup runs **Nudge** as **Layer 1 (Home / Daily Warm-Up / Study Hub)** at `/` sharing a single `unmocked.db` SQLite database and account session with **UnMocked Pro** (`/home`, `/test*`, `/study-room*`) behind one Nginx domain.

---

## 1. Architecture on One EC2 Instance

```
Browser (Port 80 / 443 via Nginx)
  ├── /                ──▶ nudge-web (Next.js, Port 3000)
  ├── /api/nudge/*     ──▶ nudge-web (Next.js Auth, Email OTP, Daily Packs, Session Logs)
  ├── /home, /test*    ──▶ unmocked-api (Express + Vite Dist, Port 3001)
  ├── /socket.io/*     ──▶ unmocked-api (Socket.IO live rooms & chess, Port 3001)
  └── /api/*           ──▶ unmocked-api (Port 3001, admin protected by signed nudge_session)

Background Workers (PM2)
  └── nudge-imap-worker ──▶ Polls Gmail IMAP every 30 min -> writes both `nudge_daily_packs` & `daily_updates`
                            (`unmocked-api` runs with `DISABLE_UNMOCKED_EMAIL_SYNC=true` so it does not double-poll)

Shared Storage (WAL mode enabled)
  └── /home/ubuntu/nudge/data/unmocked.db (resolved via root `.env` `DATABASE_PATH`)
```

---

## 2. EC2 Environment Setup (Ubuntu 22.04 / 24.04)

```bash
# Install Node.js 20+ and PM2
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs nginx sqlite3 build-essential python3
sudo npm install -g pm2
```

Place your SQLite database file (for example `/home/ubuntu/nudge/data/unmocked.db`) — **or** use the built-in one-time setup page `/upload-db` right after starting the app — and configure `.env`:

```bash
cd /home/ubuntu/nudge
mkdir -p data
cp .env.example .env
nano .env
```

Set these key values in `.env`:

```env
DATABASE_PATH=/home/ubuntu/nudge/data/unmocked.db
NUDGE_AUTH_SECRET=<run: openssl rand -hex 32>
DB_UPLOAD_TOKEN=                   # optional extra setup token for /upload-db (defaults to NUDGE_AUTH_SECRET)
COOKIE_SECURE=false                 # set true once HTTPS / Certbot is enabled, false for plain HTTP
NEXT_PUBLIC_UNMOCKED_URL=/home
IMAP_USER=your-gmail@gmail.com
IMAP_PASS=xxxx-xxxx-xxxx-xxxx       # 16-char Google App Password (used for IMAP + Email OTP!)
IMAP_ALLOWED_SENDER=                # optional sender whitelist
```

> **One-Time Browser DB Upload (`/upload-db`):** Once Nginx & PM2 are up, open `http://your-ec2-ip/upload-db`, paste your `DB_UPLOAD_TOKEN` (or `NUDGE_AUTH_SECRET`), and select your existing `unmocked.db`. It validates SQLite integrity, adds all `nudge_*` tables in place, reloads both `nudge-web` & `unmocked-api`, writes a one-time lock marker, and automatically deletes `src/app/upload-db` and `src/app/api/nudge/upload-db` so `/upload-db` immediately returns `404 Not Found`.

> **Important:** `NUDGE_AUTH_SECRET` must stay set and shared across `nudge-web` and `unmocked-api` (`ecosystem.config.js` loads root `.env` and passes the resolved `DATABASE_PATH` to all 3 PM2 processes) so signed `nudge_session` cookies authenticate both Nudge and `/api/admin/*`.

---

## 3. Build & Start with PM2

Make sure `src/data/starterPacks.ts` and `src/data/focusData.ts` are present in the repo working tree (if not tracked in git, copy them into `src/data/` before compiling).

```bash
cd /home/ubuntu/nudge
npm run install:all
npx tsc --noEmit
npm run build:all
pm2 start ecosystem.config.js
pm2 save
pm2 startup   # run the printed sudo command so all 3 processes boot cleanly after EC2 reboot
```

Verify all 3 processes:

```bash
pm2 status
pm2 logs nudge-web
pm2 logs unmocked-api
pm2 logs nudge-imap-worker
```

---

## 4. Enable Nginx Routing (`/` = Nudge Home, `/home` & `/test*` = UnMocked Pro)

```bash
sudo cp deploy/nginx-nudge-unmocked.conf /etc/nginx/sites-available/nudge-unmocked
sudo ln -sf /etc/nginx/sites-available/nudge-unmocked /etc/nginx/sites-enabled/nudge-unmocked
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t && sudo systemctl reload nginx
```

(Recommended SSL with Let's Encrypt):
```bash
sudo apt-get install -y certbot python3-certbot-nginx
sudo certbot --nginx -d your-domain.com
```
Once SSL is enabled, set `COOKIE_SECURE=true` in `.env` and run `pm2 restart nudge-web unmocked-api --update-env`.

### Safe Database Backups (WAL Mode)

Because SQLite runs in `WAL` mode, avoid raw `cp` of only `.db`. Either:
- Click **Download DB Backup** in `/admin` (authenticated via `nudge_session`, generates a consistent single-file snapshot with `VACUUM INTO`), or
- Run on EC2: `sqlite3 /home/ubuntu/nudge/data/unmocked.db ".backup '/tmp/unmocked_backup.db'"`.

---

## 5. Quick-Start Daily Email Format (IMAP)

Send an email to `IMAP_USER` with either structured JSON (fenced in ```` ```json ... ``` ````) or plain `Exam:` / `Topic:` / `Q1:` lines. Example JSON payload:

```json
{
  "date": "2026-11-28",
  "exam_name": "SSC CGL",
  "exam_category": "ssc_cgl",
  "subject_name": "Quantitative Aptitude",
  "main_topic": "Trigonometric Identities & Maxima-Minima",
  "estimated_minutes": 35,
  "warmup_questions": [
    {
      "prompt": "If tan(θ) + cot(θ) = 2, find tan^100(θ) + cot^100(θ).",
      "answer": "2",
      "explanation": "tan(θ) + cot(θ) = 2 implies θ = 45°, so 1^100 + 1^100 = 2.",
      "quickTrick": "Whenever x + 1/x = 2, set x = 1 immediately."
    }
  ],
  "focus_patterns": [
    {
      "title": "Symmetric Value Substitution (θ = 45°)",
      "pattern": "sin θ + cos θ or tan θ + cot θ identities",
      "drillTip": "Check denominator ≠ 0 before plugging 45°.",
      "category": "must_see"
    }
  ],
  "agenda_tasks": [
    { "title": "Complete 3-question Trigonometry Warm-Up", "estimatedMinutes": 10 },
    { "title": "Solve 20 PYQs on Maxima-Minima in UnMocked Pro", "estimatedMinutes": 25 }
  ]
}
```

When you finalize your exact daily mail format, only `src/lib/server/dailyMailCore.js` needs a small parser tweak—the DB schema, UI hydration, and PM2 worker stay untouched.
