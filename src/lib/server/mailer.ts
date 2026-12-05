import nodemailer from 'nodemailer';

export interface SendOtpMailResult {
  sent: boolean;
  reason?: string;
}

export async function sendPasswordResetOtpEmail(
  recipientEmail: string,
  recipientName: string,
  otp: string
): Promise<SendOtpMailResult> {
  const user = process.env.SMTP_USER || process.env.IMAP_USER || '';
  const pass = process.env.SMTP_PASS || process.env.IMAP_PASS || '';
  const host = process.env.SMTP_HOST || 'smtp.gmail.com';
  const port = Number(process.env.SMTP_PORT || '465');

  if (!user || !pass || user.includes('your-email')) {
    console.warn(
      `[Nudge Mailer] SMTP credentials not configured. Dev OTP for ${recipientEmail}: ${otp}`
    );
    return { sent: false, reason: 'missing_credentials' };
  }

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; max-width: 480px; margin: 0 auto; background: #f7f5ed; color: #18221b; padding: 28px; border-radius: 18px; border: 1px solid #e2ded4;">
      <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 18px;">
        <div style="width: 32px; height: 32px; border-radius: 9px; background: #4e7355; color: #f7f5ed; font-weight: 900; font-size: 17px; line-height: 32px; text-align: center;">N</div>
        <span style="font-weight: 800; font-size: 18px; letter-spacing: -0.02em;">Nudge</span>
      </div>
      <h2 style="margin: 0 0 10px 0; font-size: 20px;">Password Reset OTP</h2>
      <p style="margin: 0 0 18px 0; color: #536356; font-size: 14px; line-height: 1.5;">
        Hi ${recipientName || 'there'}, use this 6-digit verification code to reset your Nudge & UnMocked Pro password. It expires in <strong>10 minutes</strong>.
      </p>
      <div style="background: #ffffff; border: 2px solid #4e7355; border-radius: 14px; padding: 18px; text-align: center; font-size: 32px; font-weight: 900; letter-spacing: 8px; color: #18221b; font-family: monospace;">
        ${otp}
      </div>
      <p style="margin: 18px 0 0 0; color: #7f9183; font-size: 12px;">
        If you didn't request this reset, you can safely ignore this email.
      </p>
    </div>
  `;

  await transporter.sendMail({
    from: `"Nudge Study Activation" <${user}>`,
    to: recipientEmail,
    subject: `${otp} is your Nudge password reset code`,
    text: `Your Nudge password reset OTP is ${otp}. It expires in 10 minutes.`,
    html,
  });

  return { sent: true };
}
