import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { getDatabasePath } from '@/lib/server/db';

export const DB_UPLOAD_LOCK_FILENAME = '.db-upload-completed.lock';

export function getUploadLockPath(dbPath = getDatabasePath()): string {
  return path.join(path.dirname(dbPath), DB_UPLOAD_LOCK_FILENAME);
}

export function getUploadDeletionTargets(rootDir = process.cwd()): string[] {
  return [
    path.join(rootDir, 'src', 'app', 'upload-db'),
    path.join(rootDir, 'src', 'app', 'api', 'nudge', 'upload-db'),
  ];
}

export function isUploadLocked(dbPath = getDatabasePath()): boolean {
  if (fs.existsSync(getUploadLockPath(dbPath))) {
    return true;
  }
  const pageFile = path.join(process.cwd(), 'src', 'app', 'upload-db', 'page.tsx');
  if (!fs.existsSync(pageFile)) {
    return true;
  }
  return false;
}

export interface UploadTokenConfig {
  configured: boolean;
  mode: 'DB_UPLOAD_TOKEN' | 'NUDGE_AUTH_SECRET' | 'none';
  token: string;
}

function isUsableSecret(val: string | undefined): val is string {
  if (!val) return false;
  const trimmed = val.trim();
  if (trimmed.length < 16) return false;
  if (/^change[-_]?me/i.test(trimmed)) return false;
  return true;
}

export function resolveExpectedUploadToken(): UploadTokenConfig {
  const dedicated = process.env.DB_UPLOAD_TOKEN;
  if (isUsableSecret(dedicated)) {
    return {
      configured: true,
      mode: 'DB_UPLOAD_TOKEN',
      token: dedicated.trim(),
    };
  }
  const authSecret = process.env.NUDGE_AUTH_SECRET;
  if (isUsableSecret(authSecret)) {
    return {
      configured: true,
      mode: 'NUDGE_AUTH_SECRET',
      token: authSecret.trim(),
    };
  }
  return {
    configured: false,
    mode: 'none',
    token: '',
  };
}

export function verifyUploadToken(provided: string, expected: string): boolean {
  const a = crypto.createHash('sha256').update(provided.trim()).digest();
  const b = crypto.createHash('sha256').update(expected.trim()).digest();
  return crypto.timingSafeEqual(a, b);
}
