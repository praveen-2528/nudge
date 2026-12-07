import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { dbGet, UserRow } from './db';

export const SESSION_COOKIE_NAME = 'nudge_session';
const SESSION_MAX_AGE_SEC = 60 * 60 * 24 * 30; // 30 days

export interface PublicUser {
  id: number;
  name: string;
  email: string;
  profile_pic: string | null;
  is_admin: boolean;
  xp: number;
}

export function getSessionSecret(): string {
  const configured = process.env.NUDGE_AUTH_SECRET || process.env.SESSION_SECRET;
  if (configured && configured.length >= 16) {
    return configured;
  }
  // Ephemeral deterministic dev secret fallback when env var is omitted
  return crypto
    .createHash('sha256')
    .update(process.env.DATABASE_PATH || 'nudge-local-dev-secret-change-in-prod')
    .digest('hex');
}

export function signInternalAction(action: string, ts: number): string {
  return crypto
    .createHmac('sha256', getSessionSecret())
    .update(`internal-db-sync:${ts}:${action}`)
    .digest('hex');
}

export function sanitizeUser(row: UserRow): PublicUser {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    profile_pic: row.profile_pic ?? null,
    is_admin: row.is_admin === 1 || row.is_admin === true,
    xp: typeof row.xp === 'number' ? row.xp : 0,
  };
}

export async function hashPassword(password: string): Promise<string> {
  const salt = await bcrypt.genSalt(10);
  return bcrypt.hash(password, salt);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function generateNumericOtp(): string {
  return crypto.randomInt(100000, 1000000).toString();
}

export function hashOtp(email: string, otp: string): string {
  return crypto
    .createHmac('sha256', getSessionSecret())
    .update(`${email.trim().toLowerCase()}:${otp.trim()}`)
    .digest('hex');
}

export function verifyOtpHash(email: string, otp: string, expectedHash: string): boolean {
  const actualHash = hashOtp(email, otp);
  const a = Buffer.from(actualHash, 'hex');
  const b = Buffer.from(expectedHash, 'hex');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function signSessionToken(userId: number, email: string): string {
  const payload = Buffer.from(
    JSON.stringify({
      uid: userId,
      email,
      exp: Math.floor(Date.now() / 1000) + SESSION_MAX_AGE_SEC,
    })
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

export function verifySessionToken(
  token: string | undefined
): { uid: number; email: string } | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(payload)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      uid: number;
      email: string;
      exp: number;
    };
    if (!parsed.uid || !parsed.exp || parsed.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return { uid: parsed.uid, email: parsed.email };
  } catch {
    return null;
  }
}

export function attachSessionCookie(res: NextResponse, user: PublicUser): void {
  const token = signSessionToken(user.id, user.email);
  res.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.COOKIE_SECURE === 'true',
    path: '/',
    maxAge: SESSION_MAX_AGE_SEC,
  });
}

export function clearSessionCookie(res: NextResponse): void {
  res.cookies.set(SESSION_COOKIE_NAME, '', {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  });
}

export async function getCurrentUser(): Promise<PublicUser | null> {
  try {
    const cookieStore = await cookies();
    const raw = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    const verified = verifySessionToken(raw);
    if (!verified) return null;

    const user = await dbGet<UserRow>(
      'SELECT id, name, email, password_hash, profile_pic, is_admin, xp FROM users WHERE id = ?',
      [verified.uid]
    );
    if (!user) return null;
    return sanitizeUser(user);
  } catch {
    return null;
  }
}
