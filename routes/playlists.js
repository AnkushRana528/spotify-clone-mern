const express = require('express');
const { body, param, query } = require('express-validator');
const Playlist = require('../models/Playlist');
const Song = require('../models/Song');
const User = require('../models/User');
const { authRequired: authenticate, requireRole } = require('../middleware/auth');
const { validate } = require('../middleware/validation');

const router = express.Router();

const enrichPublicPlaylists = async (playlists, viewerUser = null) => {
  const likedSet = new Set((viewerUser?.likedPlaylists || []).map((id) => id.toString()));
  return Promise.all(
    playlists.map(async (playlist) => {
      const likeCount = await User.countDocuments({ likedPlaylists: playlist._id });
      return { ...playlist.toObject(), songCount: (playlist.songs || []).length, likeCount, isLiked: likedSet.has(playlist._id.toString()) };
    })
  );
};

router.get('/public',
  validate([
    query('q').optional().trim().isLength({ min: 1, max: 80 }),
    query('sort').optional().isIn(['newest', 'popular']),
  ]),
  async (req, res) => {
    try {
      const filter = { isPublic: true };
      if (req.query.q) filter.name = { $regex: req.query.q, $options: 'i' };
      const playlists = await Playlist.find(filter)
        .populate('owner', 'name email')
        .populate({ path: 'songs', select: 'title genre artist', populate: { path: 'artist', select: 'name' } })
        .sort({ createdAt: -1 }).limit(50);
      const enriched = await enrichPublicPlaylists(playlists, null);
      if (req.query.sort === 'popular') enriched.sort((a, b) => b.likeCount - a.likeCount || b.songCount - a.songCount);
      return res.json(enriched);
    } catch (error) {
      return res.status(500).json({ message: 'Could not fetch public playlists.', error: error.message });
    }
  }
);

router.get('/public/:playlistId',
  validate([param('playlistId').isMongoId()]),
  async (req, res) => {
    try {
      const playlist = await Playlist.findOne({ _id: req.params.playlistId, isPublic: true })
        .populate('owner', 'name email')
        .populate({ path: 'songs', select: 'title genre audioUrl playCount artist', populate: { path: 'artist', select: 'name email' } });
      if (!playlist) return res.status(404).json({ message: 'Public playlist not found.' });
      const likeCount = await User.countDocuments({ likedPlaylists: playlist._id });
      return res.json({ ...playlist.toObject(), songCount: (playlist.songs || []).length, likeCount });
    } catch (error) {
      return res.status(500).json({ message: 'Could not fetch public playlist.', error: error.message });
    }
  }
);

router.get('/liked', authenticate, async (req, res) => {
  try {
    const user = await User.findById(req.user._id)
      .populate({ path: 'likedPlaylists', match: { isPublic: true }, populate: [{ path: 'owner', select: 'name email' }, { path: 'songs', select: 'title genre artist', populate: { path: 'artist', select: 'name' } }] })
      .select('likedPlaylists');
    const playlists = (user?.likedPlaylists || []).filter(Boolean);
    const enriched = await enrichPublicPlaylists(playlists, user);
    return res.json(enriched);
  } catch (error) {
    return res.status(500).json({ message: 'Could not fetch liked playlists.', error: error.message });
  }
});

router.get('/', authenticate, async (req, res) => {
  try {
    const playlists = await Playlist.find({ owner: req.user._id }).populate('songs', 'title genre audioUrl artist').sort({ createdAt: -1 });
    return res.json(playlists);
  } catch (error) {
    return res.status(500).json({ message: 'Could not fetch playlists.', error: error.message });
  }
});

router.post('/', authenticate,
  validate([body('name').trim().isLength({ min: 2, max: 80 }), body('isPublic').optional().isBoolean()]),
  async (req, res) => {
    try {
      const { name, isPublic = false } = req.body;
      const playlist = await Playlist.create({ name, isPublic, owner: req.user._id, songs: [] });
      return res.status(201).json(playlist);
    } catch (error) {
      return res.status(500).json({ message: 'Could not create playlist.', error: error.message });
    }
  }
);

router.post('/:playlistId/like', authenticate,
  validate([param('playlistId').isMongoId()]),
  async (req, res) => {
    try {
      const playlist = await Playlist.findOne({ _id: req.params.playlistId, isPublic: true });
      if (!playlist) return res.status(404).json({ message: 'Public playlist not found.' });
      const alreadyLiked = (req.user.likedPlaylists || []).some((id) => id.toString() === playlist.id);
      if (!alreadyLiked) { req.user.likedPlaylists = req.user.likedPlaylists || []; req.user.likedPlaylists.push(playlist._id); await req.user.save(); }
      const likeCount = await User.countDocuments({ likedPlaylists: playlist._id });
      return res.json({ message: alreadyLiked ? 'Playlist already liked.' : 'Playlist liked successfully.', playlistId: playlist._id, isLiked: true, likeCount });
    } catch (error) {
      return res.status(500).json({ message: 'Could not like playlist.', error: error.message });
    }
  }
);

router.delete('/:playlistId/like', authenticate,
  validate([param('playlistId').isMongoId()]),
  async (req, res) => {
    try {
      const playlist = await Playlist.findOne({ _id: req.params.playlistId, isPublic: true });
      if (!playlist) return res.status(404).json({ message: 'Public playlist not found.' });
      const before = (req.user.likedPlaylists || []).length;
      req.user.likedPlaylists = (req.user.likedPlaylists || []).filter((id) => id.toString() !== playlist.id);
      const wasLiked = req.user.likedPlaylists.length !== before;
      await req.user.save();
      const likeCount = await User.countDocuments({ likedPlaylists: playlist._id });
      return res.json({ message: wasLiked ? 'Playlist unliked successfully.' : 'Playlist was not liked.', playlistId: playlist._id, isLiked: false, likeCount });
    } catch (error) {
      return res.status(500).json({ message: 'Could not unlike playlist.', error: error.message });
    }
  }
);

router.post('/:playlistId/songs/:songId', authenticate,
  validate([param('playlistId').isMongoId(), param('songId').isMongoId()]),
  async (req, res) => {
    try {
      const playlist = await Playlist.findOne({ _id: req.params.playlistId, owner: req.user._id });
      if (!playlist) return res.status(404).json({ message: 'Playlist not found.' });
      const song = await Song.findById(req.params.songId);
      if (!song) return res.status(404).json({ message: 'Song not found.' });
      const alreadyAdded = playlist.songs.some((id) => id.toString() === req.params.songId);
      if (!alreadyAdded) { playlist.songs.push(song._id); await playlist.save(); }
      const populated = await playlist.populate('songs', 'title genre audioUrl artist');
      return res.json({ message: alreadyAdded ? 'Song already exists in playlist.' : 'Song added to playlist.', playlist: populated });
    } catch (error) {
      return res.status(500).json({ message: 'Could not add song to playlist.', error: error.message });
    }
  }
);

router.delete('/:playlistId/songs/:songId', authenticate,
  validate([param('playlistId').isMongoId(), param('songId').isMongoId()]),
  async (req, res) => {
    try {
      const playlist = await Playlist.findOne({ _id: req.params.playlistId, owner: req.user._id });
      if (!playlist) return res.status(404).json({ message: 'Playlist not found.' });
      const before = playlist.songs.length;
      playlist.songs = playlist.songs.filter((id) => id.toString() !== req.params.songId);
      if (playlist.songs.length === before) return res.status(404).json({ message: 'Song is not in the playlist.' });
      await playlist.save();
      const populated = await playlist.populate('songs', 'title genre audioUrl artist');
      return res.json({ message: 'Song removed from playlist.', playlist: populated });
    } catch (error) {
      return res.status(500).json({ message: 'Could not remove song from playlist.', error: error.message });
    }
  }
);

module.exports = router;