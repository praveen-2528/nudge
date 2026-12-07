/* eslint-disable @typescript-eslint/no-require-imports */
const fs = require('fs');
const http = require('http');
const net = require('net');
const path = require('path');
const { spawn } = require('child_process');

const PROJECT_ROOT = path.resolve(__dirname, '..');

function loadEnv(filePath) {
  if (!fs.existsSync(filePath)) return;
  const content = fs.readFileSync(filePath, 'utf8');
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
    if (!(key in process.env)) {
      process.env[key] = value;
    }
  }
}

loadEnv(path.join(PROJECT_ROOT, '.env'));
loadEnv(path.join(PROJECT_ROOT, '.env.local'));

const PUBLIC_PORT = Number(process.env.PORT || '3000');
const NUDGE_PORT = Number(process.env.NUDGE_PORT || '3002');
const UNMOCKED_PORT = Number(process.env.UNMOCKED_PORT || '3001');
const DATABASE_PATH = path.resolve(
  PROJECT_ROOT,
  process.env.DATABASE_PATH || './data/unmocked.db'
);
const defaultUnmockedDir = fs.existsSync(
  path.join(PROJECT_ROOT, 'unmocked-pro', 'backend', 'server.js')
)
  ? path.join(PROJECT_ROOT, 'unmocked-pro', 'backend')
  : 'D:/unmocked-pro-inspect/unmocked-pro-main/backend';
const UNMOCKED_BACKEND_DIR = path.resolve(
  process.env.UNMOCKED_DIR || defaultUnmockedDir
);

fs.mkdirSync(path.dirname(DATABASE_PATH), { recursive: true });

function pickTargetPort(urlStr) {
  const pathname = String(urlStr || '/').split('?')[0];
  if (
    pathname === '/' ||
    pathname === '/icon.svg' ||
    pathname === '/upload-db' ||
    pathname.startsWith('/upload-db/') ||
    pathname.startsWith('/_next/') ||
    pathname.startsWith('/nudge-assets/') ||
    pathname === '/api/nudge' ||
    pathname.startsWith('/api/nudge/')
  ) {
    return NUDGE_PORT;
  }
  return UNMOCKED_PORT;
}

function prefixStream(stream, tag) {
  let buf = '';
  stream.on('data', (chunk) => {
    buf += chunk.toString();
    const lines = buf.split(/\r?\n/);
    buf = lines.pop() || '';
    for (const line of lines) {
      if (line.trim()) console.log(`[${tag}] ${line}`);
    }
  });
}

let isShuttingDown = false;
const children = [];

function spawnService(tag, command, args, cwd, extraEnv) {
  const child = spawn(command, args, {
    cwd,
    env: { ...process.env, ...extraEnv },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  prefixStream(child.stdout, tag);
  prefixStream(child.stderr, tag);
  child.on('exit', (code, signal) => {
    console.log(`[${tag}] exited (code=${code}, signal=${signal})`);
    if (!isShuttingDown) {
      console.error(`[gateway] ${tag} stopped unexpectedly; shutting down gateway.`);
      shutdown(code || 1);
    }
  });
  children.push(child);
  return child;
}

const server = http.createServer((req, res) => {
  const targetPort = pickTargetPort(req.url);
  const headers = {
    ...req.headers,
    'x-forwarded-host': req.headers.host || `127.0.0.1:${PUBLIC_PORT}`,
    'x-forwarded-proto': 'http',
  };

  const proxyReq = http.request(
    {
      hostname: '127.0.0.1',
      port: targetPort,
      path: req.url,
      method: req.method,
      headers,
    },
    (proxyRes) => {
      res.writeHead(proxyRes.statusCode || 502, proxyRes.headers);
      proxyRes.pipe(res);
    }
  );

  proxyReq.on('error', (err) => {
    if (!res.headersSent) {
      res.writeHead(503, { 'Content-Type': 'text/plain', 'Retry-After': '1' });
      res.end(`Upstream service on port ${targetPort} is starting or unavailable (${err.code}).`);
    } else {
      res.end();
    }
  });

  req.pipe(proxyReq);
});

// Forward WebSocket upgrades (Socket.IO live rooms, chess, quiz duel)
server.on('upgrade', (req, socket, head) => {
  const targetPort = pickTargetPort(req.url);
  const upstream = net.connect(targetPort, '127.0.0.1', () => {
    const rawHeaders = [];
    for (let i = 0; i < req.rawHeaders.length; i += 2) {
      rawHeaders.push(`${req.rawHeaders[i]}: ${req.rawHeaders[i + 1]}`);
    }
    const headerBlock = `${req.method} ${req.url} HTTP/${req.httpVersion}\r\n${rawHeaders.join('\r\n')}\r\n\r\n`;
    upstream.write(headerBlock);
    if (head && head.length > 0) {
      upstream.write(head);
    }
    socket.pipe(upstream);
    upstream.pipe(socket);
  });

  const closeBoth = () => {
    socket.destroy();
    upstream.destroy();
  };
  upstream.on('error', closeBoth);
  socket.on('error', closeBoth);
});

function shutdown(exitCode = 0) {
  if (isShuttingDown) return;
  isShuttingDown = true;
  console.log('[gateway] Shutting down unified services...');
  for (const child of children) {
    if (!child.killed) {
      child.kill('SIGTERM');
    }
  }
  server.close(() => process.exit(exitCode));
  setTimeout(() => {
    for (const child of children) {
      if (!child.killed) child.kill('SIGKILL');
    }
    process.exit(exitCode);
  }, 2500).unref();
}

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));

console.log(`[gateway] Shared SQLite DB: ${DATABASE_PATH}`);
console.log(`[gateway] Starting UnMocked Pro backend on 127.0.0.1:${UNMOCKED_PORT}...`);
spawnService(
  'unmocked-pro',
  process.execPath,
  ['server.js'],
  UNMOCKED_BACKEND_DIR,
  {
    PORT: String(UNMOCKED_PORT),
    DATABASE_PATH,
  }
);

console.log(`[gateway] Starting Nudge Next.js server on 127.0.0.1:${NUDGE_PORT}...`);
const nextBin = path.join(PROJECT_ROOT, 'node_modules', 'next', 'dist', 'bin', 'next');
spawnService(
  'nudge-web',
  process.execPath,
  [nextBin, 'start', '--port', String(NUDGE_PORT), '-H', '127.0.0.1'],
  PROJECT_ROOT,
  {
    PORT: String(NUDGE_PORT),
    UNMOCKED_PORT: String(UNMOCKED_PORT),
    DATABASE_PATH,
    NEXT_PUBLIC_UNMOCKED_URL: process.env.NEXT_PUBLIC_UNMOCKED_URL || '/home',
    NODE_ENV: 'production',
  }
);

server.listen(PUBLIC_PORT, '0.0.0.0', () => {
  console.log(`[gateway] Unified Nudge + UnMocked Pro listening at http://localhost:${PUBLIC_PORT}`);
});
