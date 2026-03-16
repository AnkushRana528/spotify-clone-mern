const express = require('express');
const { param, query } = require('express-validator');  // ← Add query here
const User = require('../models/User');
const Song = require('../models/Song');
const Album = require('../models/Album');
const { authRequired: authenticate, requireRole } = require('../middleware/auth');
const { validate } = require('../middleware/validation');

const router = express.Router();

router.get('/', async (_req, res) => {
  try {
    const artists = await User.aggregate([
      { $match: { role: 'artist' } },
      {
        $lookup: {
          from: 'users',
          let: { artistId: '$_id' },
          pipeline: [
            { $match: { $expr: { $in: ['$$artistId', '$followedArtists'] } } },
            { $count: 'count' },
          ],
          as: 'followersMeta',
        },
      },
      {
        $project: {
          name: 1,
          email: 1,
          createdAt: 1,
          followerCount: {
            $ifNull: [{ $arrayElemAt: ['$followersMeta.count', 0] }, 0],
          },
        },
      },
      { $sort: { followerCount: -1, name: 1 } },
    ]);
    return res.json(artists);
  } catch (error) {
    return res.status(500).json({ message: 'Could not fetch artists.', error: error.message });
  }
});

router.get(
  '/:artistId/profile',
  authenticate,
  validate([param('artistId').isMongoId().withMessage('artistId must be a valid artist ID.')]),
  async (req, res) => {
    try {
      const artist = await User.findOne({ _id: req.params.artistId, role: 'artist' }).select('name email createdAt');
      if (!artist) return res.status(404).json({ message: 'Artist not found.' });

      const [songs, albums, followerCount] = await Promise.all([
        Song.find({ artist: artist._id }).select('_id title genre playCount createdAt').sort({ createdAt: -1 }).limit(10),
        Album.find({ artist: artist._id }).select('_id title description coverImageUrl createdAt songs').sort({ createdAt: -1 }).limit(6),
        User.countDocuments({ followedArtists: artist._id }),
      ]);

      const userDoc = await User.findById(req.user._id).select('followedArtists role');
      const isFollowing = req.user.role === 'listener' && (userDoc.followedArtists || []).some(
        (id) => id.toString() === artist.id
      );

      return res.json({
        artist, followerCount, isFollowing,
        latestSongs: songs,
        latestAlbums: albums.map((album) => ({ ...album.toObject(), trackCount: (album.songs || []).length })),
      });
    } catch (error) {
      return res.status(500).json({ message: 'Could not fetch artist profile.', error: error.message });
    }
  }
);
router.get('/me/stats', authenticate, requireRole('artist', 'admin'), async (req, res) => {
  try {
    const artistId = req.user._id;
    const [songCount, albumCount, followerCount, recentUploads, artistSongs] = await Promise.all([
      Song.countDocuments({ artist: artistId }),
      Album.countDocuments({ artist: artistId }),
      User.countDocuments({ followedArtists: artistId }),
      Song.countDocuments({ artist: artistId, createdAt: { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) } }),
      Song.find({ artist: artistId }).select('_id title genre createdAt').sort({ createdAt: -1 }),
    ]);

    const songIds = artistSongs.map((song) => song._id);
    const likeAgg = await User.aggregate([
      { $unwind: '$likedSongs' },
      { $match: { likedSongs: { $in: songIds } } },
      { $group: { _id: '$likedSongs', likes: { $sum: 1 } } },
      { $sort: { likes: -1 } },
      { $limit: 5 },
    ]);

    const likesBySongId = new Map(likeAgg.map((item) => [String(item._id), item.likes]));
    const topLikedSongs = artistSongs
      .map((song) => ({ _id: song._id, title: song.title, genre: song.genre, createdAt: song.createdAt, likes: likesBySongId.get(String(song._id)) || 0 }))
      .sort((a, b) => b.likes - a.likes)
      .slice(0, 5);

    return res.json({
      artist: { id: req.user._id, name: req.user.name, email: req.user.email },
      overview: { songCount, albumCount, followerCount, recentUploads },
      topLikedSongs,
    });
  } catch (error) {
    return res.status(500).json({ message: 'Could not fetch artist stats.', error: error.message });
  }
});

router.post('/:artistId/follow', authenticate, requireRole('listener'),
  validate([param('artistId').isMongoId().withMessage('artistId must be a valid artist ID.')]),
  async (req, res) => {
    try {
      const artist = await User.findOne({ _id: req.params.artistId, role: 'artist' });
      if (!artist) return res.status(404).json({ message: 'Artist not found.' });
      const user = await User.findById(req.user._id);
      const alreadyFollowing = (user.followedArtists || []).some((id) => id.toString() === artist.id);
      if (!alreadyFollowing) { user.followedArtists.push(artist._id); await user.save(); }
      const followerCount = await User.countDocuments({ followedArtists: artist._id });
      return res.json({ message: alreadyFollowing ? 'Already following artist.' : 'Artist followed successfully.', followedArtists: user.followedArtists, followerCount, isFollowing: true });
    } catch (error) {
      return res.status(500).json({ message: 'Could not follow artist.', error: error.message });
    }
  }
);

router.delete('/:artistId/follow', authenticate, requireRole('listener'),
  validate([param('artistId').isMongoId().withMessage('artistId must be a valid artist ID.')]),
  async (req, res) => {
    try {
      const artist = await User.findOne({ _id: req.params.artistId, role: 'artist' });
      if (!artist) return res.status(404).json({ message: 'Artist not found.' });
      const user = await User.findById(req.user._id);
      const wasFollowing = (user.followedArtists || []).some((id) => id.toString() === artist.id);
      user.followedArtists = (user.followedArtists || []).filter((id) => id.toString() !== artist.id);
      await user.save();
      const followerCount = await User.countDocuments({ followedArtists: artist._id });
      return res.json({ message: wasFollowing ? 'Artist unfollowed successfully.' : 'You were not following this artist.', followedArtists: user.followedArtists, followerCount, isFollowing: false });
    } catch (error) {
      return res.status(500).json({ message: 'Could not unfollow artist.', error: error.message });
    }
  }
);
// ═══════════════════════════════════════════════════════════════════════
// ADD THIS TO: routes/artists.js
// 
// This endpoint is missing from your current artists.js and is being
// called by the frontend. Add it after the existing routes.
// ═══════════════════════════════════════════════════════════════════════

// Add this route BEFORE the module.exports at the end of routes/artists.js

router.get('/:artistId/songs',
  validate([
    param('artistId').isMongoId().withMessage('artistId must be a valid artist ID.'),
    query('limit').optional().isInt({ min: 1, max: 100 }),
    query('page').optional().isInt({ min: 1 }),
    query('sort').optional().isIn(['newest', 'oldest', 'mostPlayed']),
  ]),
  async (req, res) => {
    try {
      const { artistId } = req.params;
      const limit = Math.min(Number(req.query.limit) || 20, 100);
      const page = Math.max(Number(req.query.page) || 1, 1);
      const skip = (page - 1) * limit;

      // Validate artist exists
      const artist = await User.findOne({ _id: artistId, role: 'artist' });
      if (!artist) {
        return res.status(404).json({ message: 'Artist not found.' });
      }

      // Determine sort order
      let sortObj = { createdAt: -1 }; // default: newest
      if (req.query.sort === 'oldest') {
        sortObj = { createdAt: 1 };
      } else if (req.query.sort === 'mostPlayed') {
        sortObj = { playCount: -1, createdAt: -1 };
      }

      // Fetch songs with pagination
      const [songs, total] = await Promise.all([
        Song.find({ artist: artistId })
          .sort(sortObj)
          .skip(skip)
          .limit(limit)
          .populate('artist', 'name email role')
          .populate('album', 'title coverImageUrl'),
        Song.countDocuments({ artist: artistId }),
      ]);

      return res.json({
        items: songs,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit) || 1,
        },
        artist: {
          id: artist._id,
          name: artist.name,
        },
      });
    } catch (error) {
      return res.status(500).json({
        message: 'Could not fetch artist songs.',
        error: error.message,
      });
    }
  }
);

// ═══════════════════════════════════════════════════════════════════════
// ALSO ADD THESE IMPORTS AT THE TOP OF routes/artists.js IF NOT PRESENT
// ═══════════════════════════════════════════════════════════════════════

// Make sure these lines exist at the top of routes/artists.js:

// ... rest of the routes ...

// Add the new route above the module.exports

module.exports = router;
