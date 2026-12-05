import { NextRequest, NextResponse } from 'next/server';
import { dbGet, dbRun, UserRow } from '@/lib/server/db';
import { hashPassword, sanitizeUser, attachSessionCookie } from '@/lib/server/auth';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const name = String(body.name || '').trim();
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');

    if (!name || !email || password.length < 6) {
      return NextResponse.json(
        { error: 'Name, valid email, and password (min 6 chars) are required.' },
        { status: 400 }
      );
    }

    const existing = await dbGet<{ id: number }>('SELECT id FROM users WHERE LOWER(email) = ?', [email]);
    if (existing) {
      return NextResponse.json({ error: 'An account with this email already exists.' }, { status: 409 });
    }

    const passwordHash = await hashPassword(password);
    const result = await dbRun(
      'INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)',
      [name, email, passwordHash]
    );

    const newUserId = result.lastID;
    await dbRun(
      'INSERT OR IGNORE INTO nudge_user_state (user_id) VALUES (?)',
      [newUserId]
    );

    const userRow = await dbGet<UserRow>(
      'SELECT id, name, email, password_hash, profile_pic, is_admin, xp FROM users WHERE id = ?',
      [newUserId]
    );
    if (!userRow) {
      return NextResponse.json({ error: 'Failed to load created account.' }, { status: 500 });
    }

    const user = sanitizeUser(userRow);
    const res = NextResponse.json({ user }, { status: 201 });
    attachSessionCookie(res, user);
    return res;
  } catch (err) {
    console.error('[Nudge Signup Error]:', err);
    return NextResponse.json({ error: 'Server error during sign up.' }, { status: 500 });
  }
}
