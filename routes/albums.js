const express = require('express');
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const { body, param } = require('express-validator');
const mongoose = require('mongoose');
const Album = require('../models/Album');
const Song = require('../models/Song');
const User = require('../models/User');
const { authRequired: authenticate, requireRole } = require('../middleware/auth');
const { validate } = require('../middleware/validation');

const router = express.Router();

// ─── Multer for cover image uploads ──────────────────────
const coverUploadsDir = path.join(__dirname, '..', 'uploads', 'covers');
fs.mkdirSync(coverUploadsDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, coverUploadsDir),
  filename: (_req, file, cb) => {
    const sanitized = file.originalname.replace(/\s+/g, '-').replace(/[^a-zA-Z0-9._-]/g, '');
    cb(null, Date.now() + '-' + sanitized);
  },
});
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB max
  fileFilter: (_req, file, cb) => {
    if (file.mimetype.startsWith('image/')) return cb(null, true);
    return cb(new Error('Only image files are allowed.'));
  },
});

router.get('/', async (_req, res) => {
  try {
    const albums = await Album.find({ isPublished: true })
      .populate('artist', 'name email role')
      .populate('songs', 'title genre audioUrl artist album')
      .sort({ createdAt: -1 });
    return res.json(albums);
  } catch (error) {
    return res.status(500).json({ message: 'Could not fetch albums.', error: error.message });
  }
});

router.get('/:albumId',
  validate([param('albumId').isMongoId().withMessage('albumId must be a valid album ID.')]),
  async (req, res) => {
    try {
      const album = await Album.findById(req.params.albumId)
        .populate('artist', 'name email role')
        .populate('songs', 'title genre audioUrl artist album');
      if (!album) return res.status(404).json({ message: 'Album not found.' });
      return res.json(album);
    } catch (error) {
      return res.status(500).json({ message: 'Could not fetch album.', error: error.message });
    }
  }
);

router.post('/', authenticate, requireRole('admin', 'artist'),
  upload.single('coverImageFile'),
  validate([
    body('title').trim().isLength({ min: 2, max: 120 }).withMessage('title must be 2-120 characters.'),
    body('description').optional().trim().isLength({ max: 600 }),
    body('artistId').optional({ values: 'falsy' }).isMongoId(),
  ]),
  async (req, res) => {
    try {
      const { title, description = '', artistId } = req.body;
      // Use uploaded file or fallback to URL if somehow provided
      const coverImageUrl = req.file
        ? '/uploads/covers/' + req.file.filename
        : (req.body.coverImageUrl || '');

      let artist = req.user;
      if (req.user.role === 'admin' && artistId) {
        if (!mongoose.Types.ObjectId.isValid(artistId)) return res.status(400).json({ message: 'artistId must be a valid artist ID.' });
        const selectedArtist = await User.findOne({ _id: artistId, role: 'artist' });
        if (!selectedArtist) return res.status(404).json({ message: 'Specified artist not found.' });
        artist = selectedArtist;
      }
      const album = await Album.create({ title, description, coverImageUrl, artist: artist._id });
      const populated = await album.populate('artist', 'name email role');
      return res.status(201).json(populated);
    } catch (error) {
      return res.status(500).json({ message: 'Could not create album.', error: error.message });
    }
  }
);

router.post('/:albumId/songs/:songId', authenticate, requireRole('admin', 'artist'),
  validate([param('albumId').isMongoId(), param('songId').isMongoId()]),
  async (req, res) => {
    try {
      const album = await Album.findById(req.params.albumId);
      if (!album) return res.status(404).json({ message: 'Album not found.' });
      const song = await Song.findById(req.params.songId);
      if (!song) return res.status(404).json({ message: 'Song not found.' });
      const albumOwnedByArtist = req.user.role === 'artist' && album.artist.toString() === req.user.id;
      const songOwnedByArtist = req.user.role === 'artist' && song.artist.toString() === req.user.id;
      const canManage = req.user.role === 'admin' || (albumOwnedByArtist && songOwnedByArtist);
      if (!canManage) return res.status(403).json({ message: 'You can only manage your own albums and songs.' });
      if (!album.songs.some((id) => id.toString() === song.id)) album.songs.push(song._id);
      song.album = album._id;
      await Promise.all([album.save(), song.save()]);
      const populated = await Album.findById(album._id).populate('artist', 'name email role').populate('songs', 'title genre audioUrl artist album');
      return res.json({ message: 'Song added to album.', album: populated });
    } catch (error) {
      return res.status(500).json({ message: 'Could not add song to album.', error: error.message });
    }
  }
);

router.delete('/:albumId/songs/:songId', authenticate, requireRole('admin', 'artist'),
  validate([param('albumId').isMongoId(), param('songId').isMongoId()]),
  async (req, res) => {
    try {
      const album = await Album.findById(req.params.albumId);
      if (!album) return res.status(404).json({ message: 'Album not found.' });
      const song = await Song.findById(req.params.songId);
      if (!song) return res.status(404).json({ message: 'Song not found.' });
      const albumOwnedByArtist = req.user.role === 'artist' && album.artist.toString() === req.user.id;
      const songOwnedByArtist = req.user.role === 'artist' && song.artist.toString() === req.user.id;
      const canManage = req.user.role === 'admin' || (albumOwnedByArtist && songOwnedByArtist);
      if (!canManage) return res.status(403).json({ message: 'You can only manage your own albums and songs.' });
      const before = album.songs.length;
      album.songs = album.songs.filter((id) => id.toString() !== song.id);
      if (before === album.songs.length) return res.status(404).json({ message: 'Song not in album.' });
      if (song.album && song.album.toString() === album.id) song.album = null;
      await Promise.all([album.save(), song.save()]);
      const populated = await Album.findById(album._id).populate('artist', 'name email role').populate('songs', 'title genre audioUrl artist album');
      return res.json({ message: 'Song removed from album.', album: populated });
    } catch (error) {
      return res.status(500).json({ message: 'Could not remove song from album.', error: error.message });
    }
  }
);

module.exports = router;