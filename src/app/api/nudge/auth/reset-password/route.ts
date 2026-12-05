import { NextRequest, NextResponse } from 'next/server';
import { dbGet, dbRun } from '@/lib/server/db';
import { hashPassword, verifyOtpHash } from '@/lib/server/auth';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const email = String(body.email || '').trim().toLowerCase();
    const otp = String(body.otp || '').trim();
    const newPassword = String(body.newPassword || '');

    if (!email || !otp || newPassword.length < 6) {
      return NextResponse.json(
        { error: 'Email, 6-digit OTP, and new password (min 6 chars) are required.' },
        { status: 400 }
      );
    }

    const tokenRow = await dbGet<{
      id: number;
      user_id: number;
      otp_hash: string;
      attempts: number;
      expires_at: string;
    }>(
      `SELECT id, user_id, otp_hash, attempts, expires_at
       FROM nudge_email_otps
       WHERE LOWER(email) = ? AND used_at IS NULL
       ORDER BY id DESC LIMIT 1`,
      [email]
    );

    if (!tokenRow) {
      return NextResponse.json({ error: 'No active OTP found. Request a new code.' }, { status: 400 });
    }

    if (tokenRow.attempts >= 5) {
      return NextResponse.json(
        { error: 'Too many invalid attempts. Please request a fresh OTP.' },
        { status: 429 }
      );
    }

    if (new Date(tokenRow.expires_at).getTime() < Date.now()) {
      return NextResponse.json({ error: 'This OTP has expired. Request a new code.' }, { status: 400 });
    }

    const valid = verifyOtpHash(email, otp, tokenRow.otp_hash);
    if (!valid) {
      await dbRun('UPDATE nudge_email_otps SET attempts = attempts + 1 WHERE id = ?', [tokenRow.id]);
      return NextResponse.json({ error: 'Invalid OTP code. Please check and try again.' }, { status: 401 });
    }

    const newHash = await hashPassword(newPassword);
    await dbRun('UPDATE users SET password_hash = ? WHERE id = ?', [newHash, tokenRow.user_id]);
    await dbRun('UPDATE nudge_email_otps SET used_at = CURRENT_TIMESTAMP WHERE id = ?', [tokenRow.id]);
    await dbRun('DELETE FROM reset_tokens WHERE user_id = ?', [tokenRow.user_id]);

    return NextResponse.json({
      ok: true,
      message: 'Password updated cleanly! You can sign in now.',
    });
  } catch (err) {
    console.error('[Nudge Reset Password Error]:', err);
    return NextResponse.json({ error: 'Failed to reset password.' }, { status: 500 });
  }
}
