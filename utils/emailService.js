const nodemailer = require('nodemailer');
const crypto = require('crypto');

// ─── Create transporter ───────────────────────────────────
function createTransporter() {
  // Use SMTP settings from .env
  // For development: use Ethereal (fake SMTP) if no SMTP configured
  if (process.env.SMTP_HOST) {
    return nodemailer.createTransport({
      host:   process.env.SMTP_HOST,
      port:   Number(process.env.SMTP_PORT) || 587,
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
  }
  // Fallback: log email to console in dev
  return null;
}

// ─── Generate verification token ─────────────────────────
function generateToken() {
  return crypto.randomBytes(32).toString('hex');
}

// ─── Send verification email ──────────────────────────────
async function sendVerificationEmail(user, token) {
  const baseUrl = process.env.APP_URL || 'http://localhost:3000';
  const link = `${baseUrl}/api/auth/verify-email?token=${token}&userId=${user._id}`;

  const html = `
    <!DOCTYPE html>
    <html>
    <body style="font-family:sans-serif;background:#0a0a0f;color:#fff;padding:40px;max-width:520px;margin:0 auto">
      <div style="background:#111118;border-radius:16px;padding:32px;border:1px solid rgba(255,255,255,0.08)">
        <div style="font-size:28px;font-weight:800;margin-bottom:4px">Spotify<span style="color:#1db954">Clone</span></div>
        <h2 style="margin:24px 0 8px;font-size:22px">Verify your email</h2>
        <p style="color:rgba(255,255,255,0.6);line-height:1.6">Hi ${user.name}, click the button below to verify your email and activate your account.</p>
        <a href="${link}" style="display:inline-block;margin-top:24px;background:#1db954;color:#022b13;font-weight:700;padding:14px 32px;border-radius:30px;text-decoration:none;font-size:15px">Verify Email</a>
        <p style="margin-top:24px;font-size:12px;color:rgba(255,255,255,0.3)">Link expires in 24 hours. If you didn't register, ignore this email.</p>
        <p style="font-size:12px;color:rgba(255,255,255,0.2);word-break:break-all">Or copy: ${link}</p>
      </div>
    </body>
    </html>
  `;

  const transporter = createTransporter();

  if (!transporter) {
    // Dev fallback — log to console
    console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('[EMAIL] Verification link for:', user.email);
    console.log('[EMAIL] Link:', link);
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
    return { dev: true, link };
  }

  await transporter.sendMail({
    from:    `"SpotifyClone" <${process.env.SMTP_USER}>`,
    to:      user.email,
    subject: 'Verify your SpotifyClone account',
    html,
  });

  return { sent: true };
}

// ─── Send password reset email ────────────────────────────
async function sendPasswordResetEmail(user, token) {
  const baseUrl = process.env.APP_URL || 'http://localhost:3000';
  const link = `${baseUrl}/reset-password.html?token=${token}&userId=${user._id}`;

  const transporter = createTransporter();
  if (!transporter) {
    console.log('[EMAIL] Password reset link for:', user.email);
    console.log('[EMAIL] Link:', link);
    return { dev: true, link };
  }

  const html = `
    <div style="font-family:sans-serif;max-width:520px;margin:0 auto">
      <h2>Reset your password</h2>
      <p>Hi ${user.name}, click below to reset your SpotifyClone password.</p>
      <a href="${link}" style="background:#1db954;color:#000;padding:12px 28px;border-radius:20px;text-decoration:none;font-weight:700">Reset Password</a>
      <p style="font-size:12px;color:#999;margin-top:16px">Expires in 1 hour. If you didn't request this, ignore this email.</p>
    </div>
  `;

  await transporter.sendMail({
    from:    `"SpotifyClone" <${process.env.SMTP_USER}>`,
    to:      user.email,
    subject: 'Reset your SpotifyClone password',
    html,
  });

  return { sent: true };
}

module.exports = { generateToken, sendVerificationEmail, sendPasswordResetEmail };