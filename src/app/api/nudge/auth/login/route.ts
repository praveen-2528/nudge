import { NextRequest, NextResponse } from 'next/server';
import { dbGet, dbRun, UserRow } from '@/lib/server/db';
import { verifyPassword, sanitizeUser, attachSessionCookie } from '@/lib/server/auth';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');

    if (!email || !password) {
      return NextResponse.json({ error: 'Email and password are required.' }, { status: 400 });
    }

    const userRow = await dbGet<UserRow>(
      'SELECT id, name, email, password_hash, profile_pic, is_admin, xp FROM users WHERE LOWER(email) = ?',
      [email]
    );

    if (!userRow) {
      return NextResponse.json({ error: 'Invalid email or password.' }, { status: 401 });
    }

    const valid = await verifyPassword(password, userRow.password_hash);
    if (!valid) {
      return NextResponse.json({ error: 'Invalid email or password.' }, { status: 401 });
    }

    await dbRun('INSERT OR IGNORE INTO nudge_user_state (user_id) VALUES (?)', [userRow.id]);

    const user = sanitizeUser(userRow);
    const res = NextResponse.json({ user });
    attachSessionCookie(res, user);
    return res;
  } catch (err) {
    console.error('[Nudge Login Error]:', err);
    return NextResponse.json({ error: 'Server error during sign in.' }, { status: 500 });
  }
}
