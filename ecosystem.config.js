const fs = require('fs');
const path = require('path');

function loadRootEnv(envPath) {
  const vars = {};
  if (!fs.existsSync(envPath)) return vars;
  const content = fs.readFileSync(envPath, 'utf8');
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIndex = line.indexOf('=');
    if (eqIndex <= 0) continue;
    const key = line.slice(0, eqIndex).trim();
    let value = line.slice(eqIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    vars[key] = value;
  }
  return vars;
}

const fileEnv = loadRootEnv(path.join(__dirname, '.env'));
const rawDbPath = process.env.DATABASE_PATH || fileEnv.DATABASE_PATH || './data/unmocked.db';
const resolvedDbPath = path.isAbsolute(rawDbPath)
  ? rawDbPath
  : path.resolve(__dirname, rawDbPath);

const sharedEnv = {
  ...fileEnv,
  NODE_ENV: 'production',
  DATABASE_PATH: resolvedDbPath,
};

module.exports = {
  apps: [
    {
      name: 'nudge-web',
      script: 'node_modules/next/dist/bin/next',
      args: 'start -p 3000 -H 0.0.0.0',
      cwd: __dirname,
      instances: 1,
      exec_mode: 'fork',
      autorestart: true,
      max_memory_restart: '700M',
      env: {
        ...sharedEnv,
        PORT: 3000,
      },
    },
    {
      name: 'unmocked-api',
      script: 'server.js',
      cwd: path.join(__dirname, 'unmocked-pro', 'backend'),
      instances: 1,
      exec_mode: 'fork',
      autorestart: true,
      max_memory_restart: '512M',
      env: {
        ...sharedEnv,
        PORT: 3001,
        DISABLE_UNMOCKED_EMAIL_SYNC: 'true',
      },
    },
    {
      name: 'nudge-imap-worker',
      script: 'scripts/imap-worker.js',
      cwd: __dirname,
      instances: 1,
      exec_mode: 'fork',
      autorestart: true,
      max_memory_restart: '256M',
      env: {
        ...sharedEnv,
      },
    },
  ],
};
