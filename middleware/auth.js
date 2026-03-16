const jwt = require('jsonwebtoken');
const User = require('../models/User');

const authRequired = async (req, res, next) => {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;

    if (!token) {
      return res.status(401).json({ message: 'Missing auth token.' });
    }

    const payload = jwt.verify(token, process.env.JWT_SECRET);

    // ✅ Do NOT use .lean() — routes need .save() and .populate() on req.user
    const user = await User.findById(payload.userId).select('-passwordHash -verificationToken -resetToken');

    if (!user) {
      return res.status(401).json({ message: 'User no longer exists.' });
    }

    // ✅ Guarantee all array fields exist for old documents
    if (!Array.isArray(user.followedArtists)) user.followedArtists = [];
    if (!Array.isArray(user.likedSongs))      user.likedSongs      = [];
    if (!Array.isArray(user.likedPlaylists))  user.likedPlaylists  = [];
    if (!Array.isArray(user.recentPlays))     user.recentPlays     = [];
    if (!Array.isArray(user.queue))           user.queue           = [];

    req.user = user;
    return next();
  } catch (error) {
    return res.status(401).json({ message: 'Invalid or expired token.' });
  }
};

const requireRole = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return res.status(403).json({ message: 'Forbidden: role does not have permission.' });
  }
  return next();
};

// ✅ All exports in one object — aliases work correctly
module.exports = {
  authRequired,
  requireRole,
  authenticate:  authRequired,
  protect:       authRequired,
  auth:          authRequired,
  verifyToken:   authRequired,
};