const bcrypt = require('bcryptjs');
const User = require('../models/User');

/**
 * Runs once on server start.
 * Creates the admin account from .env if it doesn't exist yet.
 * If the admin already exists but the password changed in .env, updates it.
 */
const seedAdmin = async () => {
  const email    = (process.env.ADMIN_EMAIL    || '').trim();
  const password = (process.env.ADMIN_PASSWORD || '').trim();
  const name     = (process.env.ADMIN_NAME     || 'Admin').trim();

  // Skip if env vars are not configured
  if (!email || !password) {
    console.warn('[seedAdmin] ADMIN_EMAIL or ADMIN_PASSWORD not set in .env — skipping admin seed.');
    return;
  }

  if (password.length < 8) {
    console.error('[seedAdmin] ADMIN_PASSWORD must be at least 8 characters. Skipping.');
    return;
  }

  try {
    const existing = await User.findOne({ email });

    if (!existing) {
      // Create admin for the first time
      const passwordHash = await bcrypt.hash(password, 12);
      await User.create({ name, email, passwordHash, role: 'admin', isVerified: true });
      console.log(`[seedAdmin] ✅ Admin account created → ${email}`);
    } else if (existing.role !== 'admin') {
      // Safety: if someone registered with the admin email before this seed ran, force-upgrade to admin
      const passwordHash = await bcrypt.hash(password, 12);
      existing.role = 'admin';
      existing.passwordHash = passwordHash;
      existing.name = name;
      existing.isVerified = true;
      await existing.save();
      console.log(`[seedAdmin] ⚠️  Existing account upgraded to admin → ${email}`);
    } else {
      // Admin exists — silently verify password is still in sync
      const isMatch = await bcrypt.compare(password, existing.passwordHash);
      if (!isMatch) {
        // Password changed in .env — update the hash
        existing.passwordHash = await bcrypt.hash(password, 12);
        existing.name = name;
        existing.isVerified = true;
        await existing.save();
        console.log(`[seedAdmin] 🔑 Admin password updated → ${email}`);
      } else {
        console.log(`[seedAdmin] ✅ Admin account OK → ${email}`);
      }
    }
  } catch (error) {
    console.error('[seedAdmin] Error seeding admin:', error.message);
  }
};

module.exports = seedAdmin;