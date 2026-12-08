# Hosting Nudge + UnMocked Pro on AWS EC2 (Single Express + Vite Server)

This setup runs **Nudge** (`/`, Notes & Checklists, 566-subtype Syllabus Tray, Daily Brief) and **UnMocked Pro** (`/home`, `/test*`, `/chess`, `/study-room*`, `/admin`) inside **one single Express + Socket.IO server** serving the compiled Vite frontend (`unmocked-pro/frontend/dist`) and sharing `data/unmocked.db` in SQLite WAL mode.

---

## 1. Architecture on One EC2 Instance

```
Browser (Port 80/443 via optional Nginx, or directly on Port 3000)
  └── unmocked-api (`node unmocked-pro/backend/server.js`, Port 3000)
        ├── Vite SPA (`/` = Nudge Home, `/home` = UnMocked Pro, `/test*`, `/admin`)
        ├── `/api/nudge/*`   (Nudge auth, bootstrap, notes, syllabus, daily sync, Email OTP)
        ├── `/api/*`         (UnMocked blueprints, results, admin, study rooms, chess)
        ├── `/socket.io/*`   (Real-time rooms, chess, chat)
        └── Built-in Cron    (Reads Google Worksheet daily at 6 AM / 7 AM IST & every 30 min -> `nudge_daily_packs` + `daily_updates`)
```

---

## 2. EC2 Environment Setup (Ubuntu 22.04 / 24.04)

```bash
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs nginx sqlite3 build-essential python3
sudo npm install -g pm2
```

Configure `.env`:

```bash
cd /home/ubuntu/nudge
mkdir -p data
cp .env.example .env
nano .env
```

Key `.env` settings:

```env
PORT=3000
DATABASE_PATH=/home/ubuntu/nudge/data/unmocked.db
NUDGE_AUTH_SECRET=<run: openssl rand -hex 32>
DB_UPLOAD_TOKEN=
COOKIE_SECURE=false        # set true once HTTPS / Certbot is enabled
GOOGLE_SHEET_URL=https://docs.google.com/spreadsheets/d/YOUR_SHEET_ID/edit?gid=0#gid=0
DAILY_SYNC_CRON=0 6,7 * * *; */30 * * * *
DAILY_SYNC_TZ=Asia/Kolkata
SMTP_USER=your-gmail@gmail.com
SMTP_PASS=xxxx-xxxx-xxxx-xxxx
```

---

## 3. Install Backend Runtime Only & Start with PM2 (Low-RAM Friendly)

The compiled frontend (`unmocked-pro/frontend/dist/`) is already pre-built and tracked in Git, so your EC2 instance skips TypeScript/Vite compilation and only installs lightweight backend production dependencies:

```bash
cd /home/ubuntu/nudge
npm ci --omit=dev --prefix unmocked-pro/backend
pm2 start ecosystem.config.js
pm2 save
pm2 startup
```

Check logs:

```bash
pm2 status
pm2 logs unmocked-api
```

---

## 4. Upload Your Existing `unmocked.db` Once (`/upload-db`)

1. Open `http://YOUR_EC2_IP:3000/upload-db` (or `https://your-domain.com/upload-db` with Nginx).
2. Enter your `DB_UPLOAD_TOKEN` (or `NUDGE_AUTH_SECRET` if `DB_UPLOAD_TOKEN` is blank).
3. Select your existing `unmocked.db` and click **Upload, Integrate & Delete This Page**.
4. The server validates integrity (`ok`), initializes Nudge tables in place, reopens the DB live, creates `.db-upload-completed.lock`, and removes `unmocked-pro/frontend/src/pages/UploadDb.jsx` and `unmocked-pro/backend/nudgeUploadHandler.js`. Re-visiting `/upload-db` returns `404 Not Found`.

---

## 5. Optional Simple Nginx + HTTPS (Port 80 / 443)

Because everything runs on port `3000`, Nginx needs only one reverse-proxy block ([nginx-nudge-unmocked.conf](deploy/nginx-nudge-unmocked.conf)):

```bash
sudo cp deploy/nginx-nudge-unmocked.conf /etc/nginx/sites-available/nudge-unmocked
sudo ln -sf /etc/nginx/sites-available/nudge-unmocked /etc/nginx/sites-enabled/nudge-unmocked
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t && sudo systemctl reload nginx
sudo apt-get install -y certbot python3-certbot-nginx
sudo certbot --nginx -d your-domain.com
```

After SSL is active, set `COOKIE_SECURE=true` in `.env` and run `pm2 restart unmocked-api --update-env`.

### 6. Low-RAM Future Code Updates
```bash
cd /home/ubuntu/nudge
git pull origin main
npm ci --omit=dev --prefix unmocked-pro/backend
pm2 restart unmocked-api --update-env
```

### Safe Database Backups (WAL Mode)
- Click **Download DB Backup** in `/admin` (`VACUUM INTO`), or run `sqlite3 /home/ubuntu/nudge/data/unmocked.db ".backup '/tmp/unmocked_backup.db'"`.
