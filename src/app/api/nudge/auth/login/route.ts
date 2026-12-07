import { NextRequest, NextResponse } from 'next/server';
import { dbAll, dbRun, UserRow } from '@/lib/server/db';
import { verifyPassword, sanitizeUser, attachSessionCookie } from '@/lib/server/auth';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const rawEmail = String(body.email || '').trim();
    const email = rawEmail.toLowerCase();
    const password = String(body.password || '');

    if (!email || !password) {
      return NextResponse.json({ error: 'Email and password are required.' }, { status: 400 });
    }

    const candidates = await dbAll<UserRow>(
      `SELECT id, name, email, password_hash, profile_pic, is_admin, xp
       FROM users
       WHERE LOWER(TRIM(email)) = ?
       ORDER BY CASE WHEN email = ? THEN 0 ELSE 1 END, id ASC`,
      [email, rawEmail]
    );

    let matchedRow: UserRow | null = null;
    for (const candidate of candidates) {
      if (await verifyPassword(password, candidate.password_hash)) {
        matchedRow = candidate;
        break;
      }
    }

    if (!matchedRow) {
      return NextResponse.json({ error: 'Invalid email or password.' }, { status: 401 });
    }

    await dbRun('INSERT OR IGNORE INTO nudge_user_state (user_id) VALUES (?)', [matchedRow.id]);

    const user = sanitizeUser(matchedRow);
    const res = NextResponse.json({ user });
    attachSessionCookie(res, user);
    return res;
  } catch (err) {
    console.error('[Nudge Login Error]:', err);
    return NextResponse.json({ error: 'Server error during sign in.' }, { status: 500 });
  }
}
