const express = require('express');
const mongoose = require('mongoose');
const { param } = require('express-validator');
const User = require('../models/User');
const Song = require('../models/Song');
const Album = require('../models/Album');
const Playlist = require('../models/Playlist');
const { authRequired: authenticate, requireRole } = require('../middleware/auth');
const { validate } = require('../middleware/validation');

const router = express.Router();

// All admin routes require authentication + admin role
router.use(authenticate, requireRole('admin'));

// ─── Get all users ────────────────────────────────────────
router.get('/users', async (req, res) => {
  try {
    const users = await User.find({})
      .select('name email role isVerified createdAt')
      .sort({ createdAt: -1 });

    return res.json({
      total: users.length,
      items: users,
    });
  } catch (error) {
    return res.status(500).json({ message: 'Could not fetch users.', error: error.message });
  }
});

// ─── Get single user ──────────────────────────────────────
router.get('/users/:id',
  validate([param('id').isMongoId().withMessage('id must be a valid user ID.')]),
  async (req, res) => {
    try {
      const user = await User.findById(req.params.id)
        .select('name email role isVerified createdAt');
      if (!user) return res.status(404).json({ message: 'User not found.' });
      return res.json(user);
    } catch (error) {
      return res.status(500).json({ message: 'Could not fetch user.', error: error.message });
    }
  }
);

// ─── Delete user ──────────────────────────────────────────
router.delete('/users/:id',
  validate([param('id').isMongoId().withMessage('id must be a valid user ID.')]),
  async (req, res) => {
    try {
      const user = await User.findById(req.params.id);
      if (!user) return res.status(404).json({ message: 'User not found.' });

      // Prevent deleting another admin
      if (user.role === 'admin') {
        return res.status(403).json({ message: 'Admin accounts cannot be deleted via this endpoint.' });
      }

      // Prevent self-deletion
      if (String(user._id) === String(req.user._id)) {
        return res.status(403).json({ message: 'You cannot delete your own account.' });
      }

      const userId = user._id;
      const userName = user.name;
      const userRole = user.role;

      // Clean up user data based on role
      if (userRole === 'artist') {
        // Delete all songs by this artist
        const songs = await Song.find({ artist: userId });
        for (const song of songs) {
          // Remove from albums
          await Album.updateMany({ songs: song._id }, { $pull: { songs: song._id } });
          // Remove from playlists
          await Playlist.updateMany({ songs: song._id }, { $pull: { songs: song._id } });
          await song.deleteOne();
        }
        // Delete all albums by this artist
        await Album.deleteMany({ artist: userId });
      }

      // Remove from other users' followedArtists
      await User.updateMany(
        { followedArtists: userId },
        { $pull: { followedArtists: userId } }
      );

      // Remove their liked songs from the record
      // (songs themselves stay, just the like association goes)
      
      // Delete their playlists
      await Playlist.deleteMany({ owner: userId });

      // Finally delete the user
      await user.deleteOne();

      return res.json({
        message: `User "${userName}" (${userRole}) deleted successfully.`,
        deletedUserId: userId,
      });
    } catch (error) {
      return res.status(500).json({ message: 'Could not delete user.', error: error.message });
    }
  }
);

// ─── Update user role ─────────────────────────────────────
router.patch('/users/:id/role',
  validate([param('id').isMongoId().withMessage('id must be a valid user ID.')]),
  async (req, res) => {
    try {
      const { role } = req.body;
      if (!['listener', 'artist'].includes(role)) {
        return res.status(400).json({ message: 'Role must be listener or artist.' });
      }

      const user = await User.findById(req.params.id);
      if (!user) return res.status(404).json({ message: 'User not found.' });
      if (user.role === 'admin') {
        return res.status(403).json({ message: 'Cannot change admin role.' });
      }

      user.role = role;
      await user.save();

      return res.json({
        message: `${user.name}'s role updated to ${role}.`,
        user: { id: user._id, name: user.name, email: user.email, role: user.role },
      });
    } catch (error) {
      return res.status(500).json({ message: 'Could not update role.', error: error.message });
    }
  }
);

// ─── Ban / Suspend user (set verified=false blocks login) ─
router.patch('/users/:id/suspend',
  validate([param('id').isMongoId().withMessage('id must be a valid user ID.')]),
  async (req, res) => {
    try {
      const user = await User.findById(req.params.id);
      if (!user) return res.status(404).json({ message: 'User not found.' });
      if (user.role === 'admin') return res.status(403).json({ message: 'Cannot suspend admin.' });

      const suspended = !user.isSuspended;
      user.isSuspended = suspended;
      // Block login by setting isVerified to false
      if (suspended) {
        user.isVerified = false;
      } else {
        user.isVerified = true;
      }
      await user.save();

      return res.json({
        message: `${user.name} has been ${suspended ? 'suspended' : 'unsuspended'}.`,
        suspended,
      });
    } catch (error) {
      return res.status(500).json({ message: 'Could not suspend user.', error: error.message });
    }
  }
);

// ─── Get platform stats ───────────────────────────────────
router.get('/stats', async (req, res) => {
  try {
    const [totalUsers, totalSongs, totalPlaylists, totalAlbums] = await Promise.all([
      User.countDocuments({}),
      Song.countDocuments({}),
      Playlist.countDocuments({}),
      Album.countDocuments({}),
    ]);

    const roleBreakdown = await User.aggregate([
      { $group: { _id: '$role', count: { $sum: 1 } } }
    ]);

    return res.json({
      totalUsers, totalSongs, totalPlaylists, totalAlbums,
      roleBreakdown,
    });
  } catch (error) {
    return res.status(500).json({ message: 'Could not fetch stats.', error: error.message });
  }
});

module.exports = router;