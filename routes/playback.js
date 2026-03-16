const express = require('express');
const { param } = require('express-validator');
const Song = require('../models/Song');   // Must be required BEFORE User populate
const User = require('../models/User');
const Album = require('../models/Album'); // ensure all related models are registered
const { authRequired: authenticate, requireRole } = require('../middleware/auth');
const { validate } = require('../middleware/validation');

const router = express.Router();

const ensureQueueArray = (user) => { if (!Array.isArray(user.queue)) user.queue = []; };

router.post('/played/:songId', authenticate,
  validate([param('songId').isMongoId().withMessage('songId must be a valid song ID.')]),
  async (req, res) => {
    try {
      const song = await Song.findById(req.params.songId);
      if (!song) return res.status(404).json({ message: 'Song not found.' });
      req.user.recentPlays = req.user.recentPlays.filter((e) => e.song.toString() !== req.params.songId);
      req.user.recentPlays.unshift({ song: song._id, playedAt: new Date() });
      req.user.recentPlays = req.user.recentPlays.slice(0, 30);
      await Promise.all([req.user.save(), Song.updateOne({ _id: song._id }, { $inc: { playCount: 1 } })]);
      return res.json({ message: 'Playback history updated.' });
    } catch (error) {
      return res.status(500).json({ message: 'Could not update playback history.', error: error.message });
    }
  }
);

router.get('/recent', authenticate, async (req, res) => {
  try {
    const populated = await User.findById(req.user._id)
      .populate({ path: 'recentPlays.song', populate: { path: 'artist', select: 'name email role' } })
      .select('recentPlays');
    const items = (populated?.recentPlays || []).filter((e) => e.song).map((e) => ({ ...e.song.toObject(), playedAt: e.playedAt }));
    return res.json(items);
  } catch (error) {
    return res.status(500).json({ message: 'Could not fetch recent plays.', error: error.message });
  }
});

router.get('/queue', authenticate, async (req, res) => {
  try {
    const user = await User.findById(req.user._id)
      .populate({ path: 'queue', populate: { path: 'artist', select: 'name email role' } })
      .select('queue');
    return res.json({ items: (user?.queue || []).filter(Boolean) });
  } catch (error) {
    return res.status(500).json({ message: 'Could not fetch queue.', error: error.message });
  }
});

router.post('/queue/clear', authenticate, async (req, res) => {
  try {
    ensureQueueArray(req.user); req.user.queue = []; await req.user.save();
    return res.json({ message: 'Queue cleared.', queueLength: 0 });
  } catch (error) {
    return res.status(500).json({ message: 'Could not clear queue.', error: error.message });
  }
});

router.post('/queue/next', authenticate, async (req, res) => {
  try {
    ensureQueueArray(req.user);
    if (!req.user.queue.length) return res.status(404).json({ message: 'Queue is empty.' });
    const nextSongId = req.user.queue.shift();
    await req.user.save();
    const song = await Song.findById(nextSongId).populate('artist', 'name email role').populate('album', 'title');
    if (!song) return res.status(404).json({ message: 'Next queued song no longer exists.' });
    return res.json({ message: 'Fetched next queued song.', song, queueLength: req.user.queue.length });
  } catch (error) {
    return res.status(500).json({ message: 'Could not fetch next queued song.', error: error.message });
  }
});

router.post('/queue/:songId', authenticate,
  validate([param('songId').isMongoId().withMessage('songId must be a valid song ID.')]),
  async (req, res) => {
    try {
      const song = await Song.findById(req.params.songId);
      if (!song) return res.status(404).json({ message: 'Song not found.' });
      ensureQueueArray(req.user); req.user.queue.push(song._id); await req.user.save();
      return res.status(201).json({ message: 'Song added to queue.', queueLength: req.user.queue.length });
    } catch (error) {
      return res.status(500).json({ message: 'Could not add song to queue.', error: error.message });
    }
  }
);

router.delete('/queue/:songId', authenticate,
  validate([param('songId').isMongoId().withMessage('songId must be a valid song ID.')]),
  async (req, res) => {
    try {
      ensureQueueArray(req.user);
      const idx = req.user.queue.findIndex((id) => id.toString() === req.params.songId);
      if (idx === -1) return res.status(404).json({ message: 'Song is not in queue.' });
      req.user.queue.splice(idx, 1); await req.user.save();
      return res.json({ message: 'Song removed from queue.', queueLength: req.user.queue.length });
    } catch (error) {
      return res.status(500).json({ message: 'Could not remove song from queue.', error: error.message });
    }
  }
);

router.get('/recommendations', authenticate, async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('likedSongs recentPlays')
      .populate('likedSongs', 'genre').populate('recentPlays.song', 'genre');
    const genreCounter = {};
    (user.likedSongs || []).forEach((s) => { if (s.genre) genreCounter[s.genre] = (genreCounter[s.genre] || 0) + 2; });
    (user.recentPlays || []).forEach((e) => { const g = e.song?.genre; if (g) genreCounter[g] = (genreCounter[g] || 0) + 1; });
    const topGenres = Object.entries(genreCounter).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([g]) => g);
    const exclusionIds = new Set([
      ...(user.likedSongs || []).map((s) => s._id.toString()),
      ...(user.recentPlays || []).map((e) => e.song?._id?.toString()).filter(Boolean),
    ]);
    const query = topGenres.length ? { genre: { $in: topGenres } } : {};
    const suggestions = await Song.find(query).populate('artist', 'name email role').sort({ createdAt: -1 }).limit(20);
    const filtered = suggestions.filter((s) => !exclusionIds.has(s._id.toString()));
    return res.json({ genresUsed: topGenres, items: filtered.slice(0, 10) });
  } catch (error) {
    return res.status(500).json({ message: 'Could not generate recommendations.', error: error.message });
  }
});

module.exports = router;