const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { body } = require('express-validator');
const User = require('../models/User');
const { validate } = require('../middleware/validation');
const { authLimiter } = require('../middleware/rateLimit');
let generateToken, sendVerificationEmail, sendPasswordResetEmail;
try {
  const em = require('../utils/emailService');
  generateToken = em.generateToken;
  sendVerificationEmail = em.sendVerificationEmail;
  sendPasswordResetEmail = em.sendPasswordResetEmail;
} catch {
  // emailService not available — use fallbacks
  const crypto = require('crypto');
  generateToken = () => crypto.randomBytes(32).toString('hex');
  sendVerificationEmail = async (user, token) => {
    const base = process.env.APP_URL || 'http://localhost:3000';
    const link = base + '/api/auth/verify-email?token=' + token + '&userId=' + user._id;
    console.log('[EMAIL] Verify link for ' + user.email + ': ' + link);
  };
  sendPasswordResetEmail = async (user, token) => {
    const base = process.env.APP_URL || 'http://localhost:3000';
    const link = base + '/reset-password.html?token=' + token + '&userId=' + user._id;
    console.log('[EMAIL] Reset link for ' + user.email + ': ' + link);
  };
}

const router = express.Router();

// ─── Validation ───────────────────────────────────────────
const registerValidation = validate([
  body('name').trim().isLength({ min: 2, max: 80 }).withMessage('name must be 2-80 characters.'),
  body('email').trim().isEmail().withMessage('email must be valid.'),
  body('password').isLength({ min: 8, max: 128 }).withMessage('password must be 8-128 characters.'),
  body('role').isIn(['artist', 'listener']).withMessage('role must be artist or listener.'),
]);

const loginValidation = validate([
  body('email').trim().isEmail().withMessage('email must be valid.'),
  body('password').isLength({ min: 1 }).withMessage('password is required.'),
]);

// ─── Register ─────────────────────────────────────────────
router.post('/register', authLimiter, registerValidation, async (req, res) => {
  try {
    const { name, email, password, role } = req.body;

    // Guard: never allow admin via register
    if (role === 'admin') {
      return res.status(403).json({ message: 'Admin accounts cannot be created via registration.' });
    }

    // Block reserved admin email
    const adminEmail = (process.env.ADMIN_EMAIL || '').toLowerCase().trim();
    if (adminEmail && email.toLowerCase().trim() === adminEmail) {
      return res.status(409).json({ message: 'This email address is reserved.' });
    }

    const existing = await User.findOne({ email });
    if (existing) return res.status(409).json({ message: 'Email already in use.' });

    const passwordHash = await bcrypt.hash(password, 10);

    // Generate verification token
    const verificationToken = generateToken();
    const verificationExpiry = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24h

    const requireVerification = process.env.REQUIRE_EMAIL_VERIFICATION === 'true';

    const user = await User.create({
      name, email, passwordHash, role,
      isVerified: !requireVerification, // auto-verified if feature disabled
      verificationToken: requireVerification ? verificationToken : null,
      verificationExpiry: requireVerification ? verificationExpiry : null,
    });

    // Send verification email if enabled
    if (requireVerification) {
      try {
        await sendVerificationEmail(user, verificationToken);
      } catch (emailErr) {
        console.error('[Auth] Email send failed:', emailErr.message);
      }
    }

    return res.status(201).json({
      message: requireVerification
        ? 'Registered! Please check your email to verify your account.'
        : 'Registered successfully.',
      user: { id: user._id, name: user.name, email: user.email, role: user.role, isVerified: user.isVerified },
      requiresVerification: requireVerification,
    });
  } catch (error) {
    return res.status(500).json({ message: 'Could not register user.', error: error.message });
  }
});

// ─── Verify Email ─────────────────────────────────────────
router.get('/verify-email', async (req, res) => {
  try {
    const { token, userId } = req.query;
    if (!token || !userId) return res.status(400).send('<h2>Invalid verification link.</h2>');

    const user = await User.findById(userId);
    if (!user) return res.status(404).send('<h2>User not found.</h2>');
    if (user.isVerified) return res.redirect('/?verified=already');
    if (user.verificationToken !== token) return res.status(400).send('<h2>Invalid or expired token.</h2>');
    if (user.verificationExpiry < new Date()) return res.status(400).send('<h2>Verification link expired. Please register again.</h2>');

    user.isVerified = true;
    user.verificationToken = null;
    user.verificationExpiry = null;
    await user.save();

    // Redirect to login with success flag
    return res.redirect('/login.html?verified=1');
  } catch (error) {
    return res.status(500).send('<h2>Verification failed. Please try again.</h2>');
  }
});

// ─── Resend Verification Email ────────────────────────────
router.post('/resend-verification', authLimiter, async (req, res) => {
  try {
    const { email } = req.body;
    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ message: 'User not found.' });
    if (user.isVerified) return res.json({ message: 'Email already verified.' });

    const verificationToken = generateToken();
    user.verificationToken = verificationToken;
    user.verificationExpiry = new Date(Date.now() + 24 * 60 * 60 * 1000);
    await user.save();
    await sendVerificationEmail(user, verificationToken);

    return res.json({ message: 'Verification email sent.' });
  } catch (error) {
    return res.status(500).json({ message: 'Could not resend email.', error: error.message });
  }
});

// ─── Login ────────────────────────────────────────────────
router.post('/login', authLimiter, loginValidation, async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (!user) return res.status(401).json({ message: 'Invalid credentials.' });

    const isValid = await bcrypt.compare(password, user.passwordHash);
    if (!isValid) return res.status(401).json({ message: 'Invalid credentials.' });

    const requireVerification = process.env.REQUIRE_EMAIL_VERIFICATION === 'true';
    if (requireVerification) {
      // Only block if isVerified is EXPLICITLY false (not undefined/null)
      if (user.isVerified === false) {
        return res.status(403).json({
          message: 'Please verify your email before logging in.',
          requiresVerification: true,
          email: user.email,
        });
      }
    } else {
      // Verification not required — auto-heal any unverified users silently
      if (!user.isVerified) {
        await user.constructor.updateOne({ _id: user._id }, { $set: { isVerified: true } });
      }
    }

    const token = jwt.sign(
      { userId: user._id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    return res.json({
      token,
      user: { id: user._id, name: user.name, email: user.email, role: user.role, isVerified: user.isVerified },
    });
  } catch (error) {
    return res.status(500).json({ message: 'Could not login.', error: error.message });
  }
});

// ─── Forgot Password ──────────────────────────────────────
router.post('/forgot-password', authLimiter, async (req, res) => {
  try {
    const { email } = req.body;
    const user = await User.findOne({ email });
    // Always return success to prevent email enumeration
    if (!user) return res.json({ message: 'If that email exists, a reset link has been sent.' });

    const resetToken = generateToken();
    user.resetToken = resetToken;
    user.resetTokenExpiry = new Date(Date.now() + 60 * 60 * 1000); // 1h
    await user.save();
    await sendPasswordResetEmail(user, resetToken);

    return res.json({ message: 'If that email exists, a reset link has been sent.' });
  } catch (error) {
    return res.status(500).json({ message: 'Could not process request.', error: error.message });
  }
});

// ─── Reset Password ───────────────────────────────────────
router.post('/reset-password', authLimiter, async (req, res) => {
  try {
    const { userId, token, newPassword } = req.body;
    if (!userId || !token || !newPassword || newPassword.length < 8) {
      return res.status(400).json({ message: 'Invalid request.' });
    }

    const user = await User.findById(userId);
    if (!user || user.resetToken !== token || user.resetTokenExpiry < new Date()) {
      return res.status(400).json({ message: 'Invalid or expired reset token.' });
    }

    user.passwordHash = await bcrypt.hash(newPassword, 10);
    user.resetToken = null;
    user.resetTokenExpiry = null;
    await user.save();

    return res.json({ message: 'Password reset successfully. You can now log in.' });
  } catch (error) {
    return res.status(500).json({ message: 'Could not reset password.', error: error.message });
  }
});

module.exports = router;