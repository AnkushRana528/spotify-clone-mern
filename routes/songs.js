const express = require('express');
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const mongoose = require('mongoose');
const { body, param, query } = require('express-validator');
const Song = require('../models/Song');
const User = require('../models/User');
const Album = require('../models/Album');
const Playlist = require('../models/Playlist');
const { authRequired: authenticate, requireRole } = require('../middleware/auth');
const { validate } = require('../middleware/validation');
const {
  uploadAudio,
  uploadCover,
  deleteFromCloudinary,
  isCloudinaryConfigured,
} = require('../utils/cloudinaryStorage');

const router = express.Router();

// ─── Local fallback dirs ──────────────────────────────────
const songUploadsDir  = path.join(__dirname, '..', 'uploads', 'songs');
const coverUploadsDir = path.join(__dirname, '..', 'uploads', 'covers');
fs.mkdirSync(songUploadsDir,  { recursive: true });
fs.mkdirSync(coverUploadsDir, { recursive: true });

// ─── Multer: memory if Cloudinary, disk otherwise ─────────
const storage = isCloudinaryConfigured()
  ? multer.memoryStorage()
  : multer.diskStorage({
      destination: (_req, file, cb) => {
        cb(null, file.fieldname === 'coverImageFile' ? coverUploadsDir : songUploadsDir);
      },
      filename: (_req, file, cb) => {
        const s = file.originalname.replace(/\s+/g, '-').replace(/[^a-zA-Z0-9._-]/g, '');
        cb(null, `${Date.now()}-${s}`);
      },
    });

const upload = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.fieldname === 'audioFile'      && file.mimetype.startsWith('audio/')) return cb(null, true);
    if (file.fieldname === 'coverImageFile' && file.mimetype.startsWith('image/')) return cb(null, true);
    return cb(new Error('Only audio and image files are allowed.'));
  },
});

// ─── Duration helper (local fallback) ────────────────────
const getLocalDuration = async (filePath) => {
  try {
    const mm = require('music-metadata');
    const meta = await mm.parseFile(filePath);
    return Math.round(meta.format.duration || 0);
  } catch { return 0; }
};

// ─── GET / ────────────────────────────────────────────────
router.get('/',
  validate([
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 100 }),
    query('artist').optional().isMongoId(),
    query('album').optional().isMongoId(),
    query('genre').optional().trim().isLength({ min: 1, max: 50 }),
    query('q').optional().trim().isLength({ min: 1, max: 120 }),
    query('sort').optional().isIn(['newest', 'oldest', 'mostPlayed', 'titleAsc']),
  ]),
  async (req, res) => {
    try {
      const page  = Number(req.query.page  || 1);
      const limit = Number(req.query.limit || 20);
      const skip  = (page - 1) * limit;
      const filter = {};
      if (req.query.artist) filter.artist = req.query.artist;
      if (req.query.album)  filter.album  = req.query.album;
      if (req.query.genre)  filter.genre  = req.query.genre;
      if (req.query.q)      filter.title  = { $regex: req.query.q, $options: 'i' };
      const sortMap = {
        newest:     { createdAt: -1 },
        oldest:     { createdAt: 1 },
        mostPlayed: { playCount: -1, createdAt: -1 },
        titleAsc:   { title: 1, createdAt: -1 },
      };
      const [songs, total, genres] = await Promise.all([
        Song.find(filter).populate('artist', 'name email role').populate('album', 'title')
          .sort(sortMap[req.query.sort] || sortMap.newest).skip(skip).limit(limit),
        Song.countDocuments(filter),
        Song.distinct('genre', {}),
      ]);
      return res.json({
        page, limit, total,
        totalPages: Math.ceil(total / limit) || 1,
        sort: req.query.sort || 'newest',
        genres: genres.filter(Boolean).sort((a, b) => a.localeCompare(b)),
        items: songs,
        storageMode: isCloudinaryConfigured() ? 'cloudinary' : 'local',
      });
    } catch (error) {
      return res.status(500).json({ message: 'Could not fetch songs.', error: error.message });
    }
  }
);

// ─── GET /search/all ──────────────────────────────────────
router.get('/search/all',
  validate([query('q').trim().isLength({ min: 1, max: 120 })]),
  async (req, res) => {
    try {
      const term  = req.query.q.trim();
      const regex = { $regex: term, $options: 'i' };
      const [songs, artists, albums, playlists] = await Promise.all([
        Song.find({ title: regex }).populate('artist', 'name email role').populate('album', 'title')
          .sort({ playCount: -1, createdAt: -1 }).limit(10),
        User.find({ role: 'artist', name: regex }).select('name email').limit(8),
        Album.find({ title: regex }).populate('artist', 'name email').sort({ createdAt: -1 }).limit(8),
        Playlist.find({ isPublic: true, name: regex }).populate('owner', 'name email')
          .populate('songs', 'title').sort({ createdAt: -1 }).limit(8),
      ]);
      return res.json({
        q: term, songs, artists, albums,
        playlists: playlists.map(p => ({ ...p.toObject(), songCount: (p.songs || []).length })),
      });
    } catch (error) {
      return res.status(500).json({ message: 'Could not perform search.', error: error.message });
    }
  }
);

// ─── GET /trending ────────────────────────────────────────
router.get('/trending', async (_req, res) => {
  try {
    const [songs, likeAgg] = await Promise.all([
      Song.find({}).populate('artist', 'name email role').populate('album', 'title')
        .sort({ playCount: -1, createdAt: -1 }).limit(50),
      User.aggregate([{ $unwind: '$likedSongs' }, { $group: { _id: '$likedSongs', likes: { $sum: 1 } } }]),
    ]);
    const likesMap = new Map(likeAgg.map(i => [String(i._id), i.likes]));
    const items = songs
      .map(s => ({ ...s.toObject(), likeCount: likesMap.get(String(s._id)) || 0, trendingScore: (s.playCount || 0) * 2 + (likesMap.get(String(s._id)) || 0) * 3 }))
      .sort((a, b) => b.trendingScore - a.trendingScore).slice(0, 10);
    return res.json({ items });
  } catch (error) {
    return res.status(500).json({ message: 'Could not fetch trending.', error: error.message });
  }
});

// ─── POST / — upload song ─────────────────────────────────
router.post('/',
  authenticate,
  requireRole('admin', 'artist'),
  upload.fields([{ name: 'audioFile', maxCount: 1 }, { name: 'coverImageFile', maxCount: 1 }]),
  validate([
    body('title').trim().isLength({ min: 1, max: 120 }),
    body('genre').optional().trim().isLength({ min: 1, max: 50 }),
    body('lyrics').optional().trim().isLength({ max: 8000 }),
    body('artistId').optional({ values: 'falsy' }).isMongoId(),
    body('albumId').optional({ values: 'falsy' }).isMongoId(),
  ]),
  async (req, res) => {
    try {
      const { title, genre, lyrics, artistId, albumId } = req.body;
      const audioFile      = req.files?.audioFile?.[0];
      const coverImageFile = req.files?.coverImageFile?.[0];
      if (!audioFile) return res.status(400).json({ message: 'audioFile is required.' });

      // Resolve artist
      let artist = req.user;
      if (req.user.role === 'admin' && artistId) {
        if (!mongoose.Types.ObjectId.isValid(artistId)) return res.status(400).json({ message: 'Invalid artistId.' });
        const sel = await User.findOne({ _id: artistId, role: 'artist' });
        if (!sel) return res.status(404).json({ message: 'Artist not found.' });
        artist = sel;
      }

      // Resolve album
      let album = null;
      if (albumId) {
        album = await Album.findById(albumId);
        if (!album) return res.status(404).json({ message: 'Album not found.' });
        const canAttach = req.user.role === 'admin' || (req.user.role === 'artist' && album.artist.toString() === req.user.id);
        if (!canAttach) return res.status(403).json({ message: 'You can only upload into your own albums.' });
      }

      let audioUrl = '', coverImageUrl = '', duration = 0;

      if (isCloudinaryConfigured()) {
        // ✅ Upload to Cloudinary
        console.log('[Upload] Uploading to Cloudinary...');
        const audioResult = await uploadAudio(audioFile.buffer, audioFile.originalname);
        audioUrl = audioResult.url;
        duration = audioResult.duration;

        if (coverImageFile) {
          const coverResult = await uploadCover(coverImageFile.buffer, coverImageFile.originalname);
          coverImageUrl = coverResult.url;
        }
        console.log('[Upload] Cloudinary upload complete:', audioUrl);
      } else {
        // Fallback: local disk
        audioUrl = `/uploads/songs/${audioFile.filename}`;
        if (coverImageFile) coverImageUrl = `/uploads/covers/${coverImageFile.filename}`;
        duration = await getLocalDuration(path.join(songUploadsDir, audioFile.filename));
      }

      const song = await Song.create({
        title, genre, audioUrl, coverImageUrl, lyrics,
        artist: artist._id,
        album:  album?._id || null,
        uploadedByRole: req.user.role,
        duration,
      });

      if (album && !album.songs.some(id => id.toString() === song.id)) {
        album.songs.push(song._id);
        await album.save();
      }

      // Notify via WebSocket
      try {
        const { notifyNewSong, notifyFollowers } = require('../utils/websocket');
        const pop = await song.populate('artist', 'name');
        notifyNewSong(pop);
        const followers = await User.find({ followedArtists: artist._id }).select('_id');
        if (followers.length) notifyFollowers(followers.map(f => String(f._id)), pop);
      } catch {}

      const populated = await song.populate('artist album', 'name email role title');
      return res.status(201).json(populated);
    } catch (error) {
      console.error('[Upload Error]', error.message);
      return res.status(500).json({ message: 'Could not add song.', error: error.message });
    }
  }
);

// ─── GET /:id/lyrics ──────────────────────────────────────
router.get('/:id/lyrics',
  validate([param('id').isMongoId()]),
  async (req, res) => {
    try {
      const song = await Song.findById(req.params.id).select('_id title lyrics artist').populate('artist', 'name');
      if (!song) return res.status(404).json({ message: 'Song not found.' });
      return res.json({ songId: song._id, title: song.title, artist: song.artist, lyrics: song.lyrics || '', hasLyrics: Boolean(song.lyrics) });
    } catch (error) {
      return res.status(500).json({ message: 'Could not fetch lyrics.', error: error.message });
    }
  }
);

// ─── DELETE /:id ──────────────────────────────────────────
router.delete('/:id',
  authenticate,
  requireRole('admin', 'artist'),
  validate([param('id').isMongoId()]),
  async (req, res) => {
    try {
      const song = await Song.findById(req.params.id);
      if (!song) return res.status(404).json({ message: 'Song not found.' });
      const isOwner = req.user.role === 'artist' && song.artist.toString() === req.user.id;
      if (!isOwner && req.user.role !== 'admin') return res.status(403).json({ message: 'You can only delete your own songs.' });

      await Album.updateOne({ _id: song.album }, { $pull: { songs: song._id } });

      if (isCloudinaryConfigured()) {
        // Delete from Cloudinary
        if (song.audioUrl?.startsWith('http')) await deleteFromCloudinary(song.audioUrl, 'video');
        if (song.coverImageUrl?.startsWith('http')) await deleteFromCloudinary(song.coverImageUrl, 'image');
      } else {
        // Delete from local disk
        if (song.audioUrl?.startsWith('/uploads/')) fs.unlink(path.join(__dirname, '..', song.audioUrl.slice(1)), () => {});
        if (song.coverImageUrl?.startsWith('/uploads/')) fs.unlink(path.join(__dirname, '..', song.coverImageUrl.slice(1)), () => {});
      }

      await song.deleteOne();
      return res.json({ message: 'Song deleted successfully.' });
    } catch (error) {
      return res.status(500).json({ message: 'Could not delete song.', error: error.message });
    }
  }
);

router.use((error, _req, res, next) => {
  if (error instanceof multer.MulterError || error.message.includes('Only audio')) {
    return res.status(400).json({ message: error.message });
  }
  return next(error);
});

module.exports = router;