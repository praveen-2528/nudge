import { NextRequest, NextResponse } from 'next/server';
import { dbGet, dbRun } from '@/lib/server/db';
import { generateNumericOtp, hashOtp } from '@/lib/server/auth';
import { sendPasswordResetOtpEmail } from '@/lib/server/mailer';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const rawEmail = String(body.email || '').trim();
    const email = rawEmail.toLowerCase();

    if (!email || !email.includes('@')) {
      return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 });
    }

    const user = await dbGet<{ id: number; name: string; email: string }>(
      `SELECT id, name, email
       FROM users
       WHERE LOWER(TRIM(email)) = ?
       ORDER BY CASE WHEN email = ? THEN 0 ELSE 1 END, id ASC`,
      [email, rawEmail]
    );

    if (!user) {
      // Avoid account enumeration while keeping UX informative
      return NextResponse.json({
        ok: true,
        message: 'If an account matches this email, a 6-digit OTP has been sent.',
      });
    }

    // Invalidate any prior unused OTPs for this user
    await dbRun(
      'UPDATE nudge_email_otps SET used_at = CURRENT_TIMESTAMP WHERE user_id = ? AND used_at IS NULL',
      [user.id]
    );

    const otp = generateNumericOtp();
    const otpHash = hashOtp(email, otp);
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();

    await dbRun(
      'INSERT INTO nudge_email_otps (user_id, email, otp_hash, expires_at) VALUES (?, ?, ?, ?)',
      [user.id, email, otpHash, expiresAt]
    );

    const mailRes = await sendPasswordResetOtpEmail(user.email, user.name, otp);

    return NextResponse.json({
      ok: true,
      mailDelivered: mailRes.sent,
      message: mailRes.sent
        ? 'A 6-digit OTP has been sent to your email. Check your inbox (and spam folder).'
        : 'SMTP credentials are not configured in .env yet — check server console logs for the test OTP.',
    });
  } catch (err) {
    console.error('[Nudge Forgot Password Error]:', err);
    return NextResponse.json(
      { error: 'Could not send OTP email. Check SMTP/IMAP settings.' },
      { status: 500 }
    );
  }
}
