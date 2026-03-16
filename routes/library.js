const express = require('express');
const { param } = require('express-validator');
const Song = require('../models/Song');
const User = require('../models/User');
const { authRequired: authenticate, requireRole } = require('../middleware/auth');
const { validate } = require('../middleware/validation');

const router = express.Router();

// ─── Get liked songs ──────────────────────────────────────
router.get('/liked', authenticate, requireRole('listener'), async (req, res) => {
  try {
    // ✅ FIX: use User.findById instead of req.user.populate()
    const user = await User.findById(req.user._id)
      .populate({
        path: 'likedSongs',
        populate: { path: 'artist', select: 'name email role' },
        options: { sort: { createdAt: -1 } },
      });

    return res.json(user.likedSongs || []);
  } catch (error) {
    return res.status(500).json({ message: 'Could not fetch liked songs.', error: error.message });
  }
});

// ─── Get following feed ───────────────────────────────────
router.get('/following-feed', authenticate, requireRole('listener'), async (req, res) => {
  try {
    // ✅ FIX: use User.findById instead of req.user.populate()
    const user = await User.findById(req.user._id).populate('followedArtists', '_id');
    const followedArtistIds = (user.followedArtists || []).map((a) => a._id);

    if (!followedArtistIds.length) {
      return res.json({ followedArtistsCount: 0, items: [] });
    }

    const songs = await Song.find({ artist: { $in: followedArtistIds } })
      .populate('artist', 'name email role')
      .populate('album', 'title')
      .sort({ createdAt: -1 })
      .limit(30);

    return res.json({ followedArtistsCount: followedArtistIds.length, items: songs });
  } catch (error) {
    return res.status(500).json({ message: 'Could not fetch following feed.', error: error.message });
  }
});

// ─── Like a song ──────────────────────────────────────────
router.post('/liked/:songId', authenticate, requireRole('listener'),
  validate([param('songId').isMongoId().withMessage('songId must be a valid song ID.')]),
  async (req, res) => {
    try {
      const song = await Song.findById(req.params.songId);
      if (!song) return res.status(404).json({ message: 'Song not found.' });

      // ✅ FIX: re-fetch user fresh to avoid stale array issues
      const user = await User.findById(req.user._id);
      const alreadyLiked = (user.likedSongs || []).some((id) => id.toString() === song.id);
      if (alreadyLiked) {
        return res.json({ message: 'Song already in liked songs.', likedSongs: user.likedSongs });
      }

      user.likedSongs.push(song._id);
      await user.save();
      return res.status(201).json({ message: 'Song added to liked songs.', likedSongs: user.likedSongs });
    } catch (error) {
      return res.status(500).json({ message: 'Could not like song.', error: error.message });
    }
  }
);

// ─── Unlike a song ────────────────────────────────────────
router.delete('/liked/:songId', authenticate, requireRole('listener'),
  validate([param('songId').isMongoId().withMessage('songId must be a valid song ID.')]),
  async (req, res) => {
    try {
      const user = await User.findById(req.user._id);
      const before = (user.likedSongs || []).length;
      user.likedSongs = (user.likedSongs || []).filter((id) => id.toString() !== req.params.songId);

      if (user.likedSongs.length === before) {
        return res.status(404).json({ message: 'Song is not in liked songs.' });
      }

      await user.save();
      return res.json({ message: 'Song removed from liked songs.', likedSongs: user.likedSongs });
    } catch (error) {
      return res.status(500).json({ message: 'Could not remove liked song.', error: error.message });
    }
  }
);

module.exports = router;